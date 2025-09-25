# Movie Search Demo - Learn to Rank Comparison

A Flask web application that demonstrates the difference between regular Elasticsearch search and Learn to Rank (LTR) search on a movie dataset.

## Features

- **Interactive Web UI**: Clean, responsive interface built with Bootstrap
- **Dual Search Modes**: Compare regular search vs Learn to Rank search
- **Real-time Results**: See search results with scores and rankings
- **Movie Details**: Display comprehensive movie information including title, overview, director, actors, genres, and ratings
- **Visual Indicators**: Clear badges to distinguish between search types

## Prerequisites

- Python 3.7 or higher
- Elasticsearch cluster with the movies index
- API key for Elasticsearch access

## Setup

### 1. Environment Configuration

First, ensure your `variables.env` file contains the required Elasticsearch configuration:

```bash
export ES_URL="https://your-elasticsearch-cluster.com:443"
export ES_API_KEY="your-api-key-here"
export INDEX_NAME="movies"
export APP_PORT=8044
```

### 2. Install Dependencies

Run the setup script to create a virtual environment and install dependencies:

```bash
source ./setup_env.sh
```

This script will:
- Create a Python virtual environment
- Install required packages from `requirements.txt`
- Validate your environment variables
- Create a `.env` file for the Flask application

### 3. Activate Virtual Environment

```bash
source venv/bin/activate
```

## Usage

### Starting the Application

```bash
python app.py
```

The application will start on `http://localhost:8044` (or the port specified in your `APP_PORT` variable)

### Using the Web Interface

1. **Enter Search Query**: Type your movie search query in the search box
2. **Choose Search Type**: 
   - Select "Regular Search" for standard Elasticsearch multi-match queries
   - Select "Learn to Rank" for LTR-enhanced search with rescoring
3. **View Results**: Compare the results between the two search methods

### Example Queries

Try these example queries to see the difference:

- "action movie with explosions"
- "romantic comedy"
- "sci-fi space adventure"
- "horror thriller"
- "drama about family"

## API Endpoints

### Search Endpoint

**POST** `/search`

Request body:
```json
{
  "query": "your search query",
  "use_ltr": true/false
}
```

Response:
```json
{
  "results": [
    {
      "title": "Movie Title",
      "overview": "Movie description...",
      "director": "Director Name",
      "actors": ["Actor 1", "Actor 2"],
      "genres": ["Genre 1", "Genre 2"],
      "rating": 8.5,
      "year": 2020,
      "score": 12.34,
      "id": "movie_id"
    }
  ],
  "total_hits": 150,
  "query": "your search query",
  "use_ltr": true
}
```

### Health Check

**GET** `/health`

Returns the application and Elasticsearch connection status.

## File Structure

```
ltr-movie-demo/
├── app.py                      # Main Flask application
├── requirements.txt            # Python dependencies
├── setup_env.sh               # Environment setup script
├── variables.env              # Environment variables
├── query-template.json        # Regular search query template
├── query-template-ltr.json    # LTR search query template
├── movies-index-mapping.json  # Elasticsearch index mapping
├── templates/
│   └── index.html            # Main web interface
├── static/
│   ├── style.css             # Custom CSS styles
│   └── script.js             # Frontend JavaScript
└── README.md                 # This file
```

## Query Templates

The application uses two query templates:

### Regular Search (`query-template.json`)
Uses Elasticsearch multi-match query across multiple fields:
- title
- overview
- actors
- director
- tags
- characters

### Learn to Rank (`query-template-ltr.json`)
Extends the regular search with:
- Rescoring using LTR model
- Window size of 50 results
- Model ID: `ltr-model-xgboost`

## Troubleshooting

### Common Issues

1. **Connection Error**: Verify your Elasticsearch URL and API key in `variables.env`
2. **Index Not Found**: Ensure the `movies` index exists in your Elasticsearch cluster
3. **LTR Model Not Found**: Make sure the LTR model `ltr-model-xgboost` is deployed in your cluster

### Health Check

Visit `http://localhost:8044/health` to verify the application and Elasticsearch connection.

### Environment Variables

Ensure these variables are set in your `variables.env`:
- `ES_URL`: Your Elasticsearch cluster URL
- `ES_API_KEY`: Your API key for authentication
- `INDEX_NAME`: The name of your movies index (default: "movies")
- `APP_PORT`: The port for the Flask application (default: 5000)

## Development

### Adding New Features

1. Modify `app.py` for backend changes
2. Update `templates/index.html` for UI changes
3. Modify `static/style.css` for styling
4. Update `static/script.js` for frontend functionality

### Testing

The application includes a health check endpoint for monitoring:
```bash
curl http://localhost:8044/health
```

## License

This project is for demonstration purposes. Please ensure you have appropriate licenses for any data or models used.
