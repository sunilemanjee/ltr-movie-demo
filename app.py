import os
import json
import re
from flask import Flask, render_template, request, jsonify
from elasticsearch import Elasticsearch
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)

def calculate_relevance_score(query, movie):
    """
    Calculate relevance score between query and movie data.
    Returns a score between 0 (poor match) and 1 (excellent match).
    """
    query_lower = query.lower()
    query_words = set(re.findall(r'\b\w+\b', query_lower))
    
    # Get movie text fields to search in
    movie_text = []
    if movie.get('title'):
        movie_text.append(movie['title'].lower())
    if movie.get('overview'):
        movie_text.append(movie['overview'].lower())
    if movie.get('director'):
        movie_text.append(movie['director'].lower())
    if movie.get('genres'):
        if isinstance(movie['genres'], list):
            movie_text.extend([g.lower() for g in movie['genres']])
        else:
            movie_text.append(movie['genres'].lower())
    if movie.get('actors'):
        if isinstance(movie['actors'], list):
            movie_text.extend([a.lower() for a in movie['actors']])
        else:
            movie_text.append(movie['actors'].lower())
    
    movie_text_combined = ' '.join(movie_text)
    movie_words = set(re.findall(r'\b\w+\b', movie_text_combined))
    
    # Calculate word overlap
    if not query_words:
        return 0.0
    
    # Exact word matches
    exact_matches = len(query_words.intersection(movie_words))
    exact_score = exact_matches / len(query_words)
    
    # Partial word matches (substring matches)
    partial_matches = 0
    for query_word in query_words:
        for movie_word in movie_words:
            if query_word in movie_word or movie_word in query_word:
                partial_matches += 0.5  # Half weight for partial matches
                break
    
    partial_score = min(partial_matches / len(query_words), 1.0)
    
    # Title match bonus
    title_bonus = 0.0
    if movie.get('title'):
        title_lower = movie['title'].lower()
        for query_word in query_words:
            if query_word in title_lower:
                title_bonus += 0.2
    
    # Genre match bonus
    genre_bonus = 0.0
    if movie.get('genres'):
        genres = movie['genres'] if isinstance(movie['genres'], list) else [movie['genres']]
        for genre in genres:
            genre_lower = genre.lower()
            for query_word in query_words:
                if query_word in genre_lower:
                    genre_bonus += 0.1
    
    # Combine scores
    total_score = (exact_score * 0.6 + partial_score * 0.3 + title_bonus + genre_bonus)
    return min(total_score, 1.0)

# Initialize Elasticsearch client
def get_elasticsearch_client():
    es_url = os.getenv('ES_URL')
    es_api_key = os.getenv('ES_API_KEY')
    index_name = os.getenv('INDEX_NAME')
    
    if not all([es_url, es_api_key, index_name]):
        raise ValueError("Missing required environment variables: ES_URL, ES_API_KEY, INDEX_NAME")
    
    return Elasticsearch(
        [es_url],
        api_key=es_api_key,
        verify_certs=True
    ), index_name

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/search', methods=['POST'])
def search():
    try:
        data = request.get_json()
        query = data.get('query', '').strip()
        use_ltr = data.get('use_ltr', False)
        use_ltr_semantic = data.get('use_ltr_semantic', False)
        
        if not query:
            return jsonify({'error': 'Query is required'}), 400
        
        es_client, index_name = get_elasticsearch_client()
        
        # Load the appropriate query template
        if use_ltr_semantic:
            with open('query-template-ltr-semantic-reranking.json', 'r') as f:
                template_content = f.read()
        elif use_ltr:
            with open('query-template-ltr.json', 'r') as f:
                template_content = f.read()
        else:
            with open('query-template.json', 'r') as f:
                template_content = f.read()
        
        # Replace the query placeholder with proper JSON escaping
        escaped_query = json.dumps(query)
        search_query_str = template_content.replace('$query', escaped_query)
        search_query = json.loads(search_query_str)
        
        # Execute search
        # For retriever-based queries, we need to use perform_request directly
        if 'retriever' in search_query:
            # For LTR & Semantic ReRanking, don't limit the size to get more results
            if 'text_similarity_reranker' in search_query:
                # LTR & Semantic ReRanking - no size limit
                response = es_client.perform_request(
                    method='POST',
                    path=f'/{index_name}/_search',
                    body=search_query,
                    headers={
                        'Content-Type': 'application/vnd.elasticsearch+json; compatible-with=9',
                        'Accept': 'application/vnd.elasticsearch+json; compatible-with=9'
                    }
                )
            else:
                # Regular LTR - limit to 20 results
                response = es_client.perform_request(
                    method='POST',
                    path=f'/{index_name}/_search',
                    body=search_query,
                    params={'size': 20},
                    headers={
                        'Content-Type': 'application/vnd.elasticsearch+json; compatible-with=9',
                        'Accept': 'application/vnd.elasticsearch+json; compatible-with=9'
                    }
                )
        else:
            # Use standard search for regular queries
            response = es_client.search(
                index=index_name,
                body=search_query,
                size=20
            )
        
        # Process results
        hits = response['hits']['hits']
        total_hits = response['hits']['total']['value']
        
        results = []
        for hit in hits:
            source = hit['_source']
            movie_data = {
                'title': source.get('title', 'N/A'),
                'overview': source.get('overview', 'N/A'),
                'director': source.get('director', 'N/A'),
                'actors': source.get('actors', 'N/A'),
                'genres': source.get('genres', 'N/A'),
                'rating': source.get('rating', 'N/A'),
                'year': source.get('year', 'N/A'),
                'score': hit.get('_score', 0),
                'id': hit['_id']
            }
            
            # Calculate relevance score
            relevance_score = calculate_relevance_score(query, movie_data)
            movie_data['relevance_score'] = relevance_score
            movie_data['is_poor_match'] = relevance_score < 0.3  # Flag poor matches
            
            results.append(movie_data)
        
        return jsonify({
            'results': results,
            'total_hits': total_hits,
            'query': query,
            'use_ltr': use_ltr,
            'use_ltr_semantic': use_ltr_semantic
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health')
def health():
    try:
        es_client, index_name = get_elasticsearch_client()
        # Test connection
        es_client.info()
        return jsonify({'status': 'healthy', 'elasticsearch': 'connected'})
    except Exception as e:
        return jsonify({'status': 'unhealthy', 'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('APP_PORT', 5000))  # Default to 5000 if not set
    app.run(debug=True, host='0.0.0.0', port=port)
