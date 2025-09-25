// JavaScript for Movie Search Demo

document.addEventListener('DOMContentLoaded', function() {
    const searchForm = document.getElementById('searchForm');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const resultsContainer = document.getElementById('resultsContainer');
    const errorAlert = document.getElementById('errorAlert');
    const resultsList = document.getElementById('resultsList');
    const searchTypeBadge = document.getElementById('searchTypeBadge');
    const totalHits = document.getElementById('totalHits');
    const errorMessage = document.getElementById('errorMessage');

    // Handle form submission
    searchForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const query = document.getElementById('searchQuery').value.trim();
        const searchType = document.querySelector('input[name="searchType"]:checked').value;
        const useLtr = searchType === 'ltr';
        const useLtrSemantic = searchType === 'ltr_semantic';
        
        if (!query) {
            showError('Please enter a search query');
            return;
        }
        
        performSearch(query, useLtr, useLtrSemantic);
    });

    // Perform search
    async function performSearch(query, useLtr, useLtrSemantic) {
        // Show loading spinner
        showLoading();
        hideError();
        hideResults();
        
        try {
            const response = await fetch('/search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    query: query,
                    use_ltr: useLtr,
                    use_ltr_semantic: useLtrSemantic
                })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Search failed');
            }
            
            displayResults(data);
            
        } catch (error) {
            showError('Search failed: ' + error.message);
        } finally {
            hideLoading();
        }
    }

    // Display search results
    function displayResults(data) {
        const { results, total_hits, query, use_ltr, use_ltr_semantic } = data;
        
        // Update search type badge
        if (use_ltr_semantic) {
            searchTypeBadge.textContent = 'LTR & Semantic ReRanking';
            searchTypeBadge.className = 'badge ltr-semantic-badge';
        } else if (use_ltr) {
            searchTypeBadge.textContent = 'Learn to Rank';
            searchTypeBadge.className = 'badge ltr-badge';
        } else {
            searchTypeBadge.textContent = 'Regular Search';
            searchTypeBadge.className = 'badge regular-badge';
        }
        
        // Update total hits
        totalHits.textContent = `${total_hits} movies found`;
        
        // Clear previous results
        resultsList.innerHTML = '';
        
        if (results.length === 0) {
            resultsList.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-search fa-3x text-muted mb-3"></i>
                    <h5 class="text-muted">No movies found</h5>
                    <p class="text-muted">Try a different search query</p>
                </div>
            `;
        } else {
            results.forEach((movie, index) => {
                const movieCard = createMovieCard(movie, index + 1);
                resultsList.appendChild(movieCard);
            });
        }
        
        showResults();
    }

    // Create movie card element
    function createMovieCard(movie, rank) {
        const card = document.createElement('div');
        card.className = 'movie-card card mb-3';
        
        const genres = Array.isArray(movie.genres) ? movie.genres : [movie.genres];
        const actors = Array.isArray(movie.actors) ? movie.actors : [movie.actors];
        
        const genreTags = genres.filter(g => g && g !== 'N/A').map(genre => 
            `<span class="genre-tag">${genre}</span>`
        ).join('');
        
        const ratingStars = generateStarRating(movie.rating);
        
        card.innerHTML = `
            <div class="card-body">
                <div class="row">
                    <div class="col-md-8">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="movie-title">${movie.title}</h5>
                            <div class="d-flex align-items-center">
                                <span class="score-badge me-2">Score: ${movie.score.toFixed(2)}</span>
                                <span class="badge bg-secondary">#${rank}</span>
                            </div>
                        </div>
                        
                        <div class="movie-meta mb-2">
                            <div class="row">
                                <div class="col-sm-6">
                                    <i class="fas fa-user me-1"></i>
                                    <strong>Director:</strong> ${movie.director}
                                </div>
                                <div class="col-sm-6">
                                    <i class="fas fa-calendar me-1"></i>
                                    <span class="movie-year">${movie.year}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="movie-meta mb-2">
                            <i class="fas fa-star rating-stars"></i>
                            <strong>Rating:</strong> ${movie.rating}/10
                            ${ratingStars}
                        </div>
                        
                        <div class="movie-meta mb-2">
                            <i class="fas fa-users me-1"></i>
                            <strong>Actors:</strong> ${actors.filter(a => a && a !== 'N/A').join(', ')}
                        </div>
                        
                        ${genreTags ? `
                        <div class="mb-2">
                            <i class="fas fa-tags me-1"></i>
                            <strong>Genres:</strong><br>
                            ${genreTags}
                        </div>
                        ` : ''}
                        
                        <div class="movie-overview">
                            <strong>Overview:</strong> ${movie.overview}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        return card;
    }

    // Generate star rating display
    function generateStarRating(rating) {
        if (!rating || rating === 'N/A') return '';
        
        const numRating = parseFloat(rating);
        const fullStars = Math.floor(numRating / 2);
        const hasHalfStar = (numRating % 2) >= 1;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
        
        let stars = '';
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="fas fa-star"></i>';
        }
        if (hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        }
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="far fa-star"></i>';
        }
        
        return `<span class="ms-2">${stars}</span>`;
    }

    // Show/hide functions
    function showLoading() {
        loadingSpinner.style.display = 'block';
    }

    function hideLoading() {
        loadingSpinner.style.display = 'none';
    }

    function showResults() {
        resultsContainer.style.display = 'block';
    }

    function hideResults() {
        resultsContainer.style.display = 'none';
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorAlert.style.display = 'block';
    }

    function hideError() {
        errorAlert.style.display = 'none';
    }

    // Add some example queries for quick testing
    const exampleQueries = [
        'action movie with explosions',
        'romantic comedy',
        'sci-fi space adventure',
        'horror thriller',
        'drama about family'
    ];

    // Add example query buttons (optional enhancement)
    function addExampleQueries() {
        const searchInput = document.getElementById('searchQuery');
        const exampleContainer = document.createElement('div');
        exampleContainer.className = 'mt-2';
        exampleContainer.innerHTML = `
            <small class="text-muted">Try these examples: </small>
            ${exampleQueries.map(query => 
                `<button type="button" class="btn btn-sm btn-outline-secondary me-1 mb-1" 
                         onclick="document.getElementById('searchQuery').value='${query}'">${query}</button>`
            ).join('')}
        `;
        searchInput.parentNode.appendChild(exampleContainer);
    }

    // Uncomment the line below to add example query buttons
    // addExampleQueries();
});
