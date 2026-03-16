"use strict";

const baseURL = `https://www.omdbapi.com/`;
const key = `ca61d6d1`;
const loadMovies = document.getElementById("loadmore");
const searchInput = document.getElementById("s");
let currentPage = 1;
let totalResults = 0;
let observer;

document.querySelector("form").addEventListener("submit", handleFormSubmit);

document.getElementById("save").addEventListener("change", handleCheckboxChange);

window.addEventListener("DOMContentLoaded", loadSavedSearch);

/**
 * Handles the form submission event: prevents default form behavior, saves the search if checkbox is checked, resets to first page, and fetches movies
 * 
 * @param {*} e - form submit event
 */
function handleFormSubmit(e) {
  e.preventDefault();
  saveSearchIfChecked();
  currentPage = 1;
  getMovies(1);
}

/**
 * Saves the current search term to localStorage if the checkbox is checked, prevents duplicate search terms from being saved
 */
function saveSearchIfChecked() {
  const saveCheckbox = document.getElementById("save");
  const searchTerm = searchInput.value;
  let searches = JSON.parse(localStorage.getItem("searches")) || [];
  if (saveCheckbox.checked) {
    if (!searches.includes(searchTerm)) {
      searches.push(searchTerm);
    }
    localStorage.setItem("searches", JSON.stringify(searches));
  }
}

/**
 * Handles changes to the save checkbox: when unchecked, removes the current search term from localStorage and clears the input field
 */
function handleCheckboxChange() {
  if (!this.checked) {
    const currentTerm = searchInput.value;
    let searches = JSON.parse(localStorage.getItem("searches")) || [];
    searches = searches.filter((term) => term !== currentTerm);
    localStorage.setItem("searches", JSON.stringify(searches));
    document.getElementById("s").value = "";
  }
}

/**
 * Loads the most recent saved search from localStorage on page load, populates the search input (if saved search exists) fetches the results and saves checkbox, or clears search input if saved search does not exist
 * 
 */
function loadSavedSearch() {
  const searches = JSON.parse(localStorage.getItem("searches")) || [];
  if (searches.length > 0) {
    searchInput.value = searches[searches.length - 1];
    document.getElementById("save").checked = true;
    getMovies(1);
  } else {
    searchInput.value = "";
  }
}

/**
 * Fetches movies from the API based on the search term and page number, handles pagination, clears previous results on first page, and manages the observer
 * 
 * @param {number} page - The page number to fetch
 */
async function getMovies(page = 1) {
  if (page === 1 && observer) {
    observer.disconnect();
  }
  const term = document.getElementById("s").value;
  currentPage = page;
  const endpoint = `${baseURL}?apiKey=${key}&s=${term}&page=${page}`;
  if (page === 1) {
    clearPreviousResults();
  }
  const moviePromise = await fetch(endpoint);
  const serverResponse = await moviePromise.json();
  if (serverResponse.Response !== "True") {
    handleNoResults(serverResponse, term);
    return;
  }
  totalResults = serverResponse.totalResults;
  if (page === 1) {
    displayResultsHeading(totalResults, term);
  }
  renderMovies(serverResponse.Search);
  manageLazyScroll(page);
}

/**
 *  Clears all previous search results and heading elements from the page
 */
function clearPreviousResults() {
  document.getElementById("results").innerHTML = "";
  document.querySelectorAll("h2").forEach((h2) => h2.remove());
}

/**
 * Handles cases where the API returns no results or an error, displays appropriate error message and hides load more
 * 
 * @param {Object} serverResponse - The response object from the API
 * @param {string} term - The search term that user inputs
 */
function handleNoResults(serverResponse, term) {
  if (serverResponse.Error === "Movie not found!") {
    const h2 = document.createElement("h2");
    h2.innerHTML = `0 Results for <span id="term">${term}</span>`;
    document.getElementById("search").insertAdjacentElement("beforebegin", h2);
    loadMovies.style.display = "none";
  } else {
    renderError(serverResponse);
  }
}

/**
 * Displays a heading showing the total number of results and search term
 * 
 * @param {number} total - The total number of results found
 * @param {string} term - The search term that was used
 */
function displayResultsHeading(total, term) {
  const h2 = document.createElement("h2");
  h2.innerHTML = `${total} results for <span id="term">${term}</span>`;
  document.getElementById("search").insertAdjacentElement("beforebegin", h2);
}

/**
 * Renders movie cards to the page with title, release year, and poster image 
 * 
 * @param {Array} movies - Array of movies from the API
 */
function renderMovies(movies) {
  movies.forEach((movie) => {
    const title = movie.Title;
    const year = movie.Year;
    const poster =
      movie.Poster !== "N/A"
        ? movie.Poster
        : `https://placehold.co/150x200?text=No+Poster`;
    const section = document.createElement("section");
    document.getElementById("results").appendChild(section);

    const div = document.createElement("div");
    section.appendChild(div);

    const h3 = document.createElement("h3");
    h3.textContent = title;
    div.appendChild(h3);

    const p = document.createElement("p");
    p.textContent = `Year released: ${year}`;
    div.appendChild(p);

    const img = document.createElement("img");
    img.src = poster;
    img.alt = title;
    div.appendChild(img);
  });
}

/**
 * Determines if more results can be loaded and sets up the intersection observer if more results exist, otherwise hides the load more element
 * 
 * @param {number} page - The current page number
 */
function manageLazyScroll(page) {
  const loadedCount = page * 10;
  if (loadedCount < totalResults) {
    setUpObserver();
  } else {
    hideLoadMore();
  }
}

/**
 * Sets up an intersection observer to automatically load more movies when the user scrolls to the load more element, and disconnects previous observer if exists
 */
function setUpObserver() {
  document.getElementById("loadmore").style.display = "flex";
  if (observer) observer.disconnect();
  observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      currentPage++;
      getMovies(currentPage);
    }
  });
  observer.observe(loadMovies);
}

/**
 * Hides the load more element and disconnects the observer when all results have been loaded, then updates the text to indicate no more results are available
 */
function hideLoadMore() {
  if (observer) observer.disconnect();
  loadMovies.textContent = "No more results";
}

/**
 * Renders an error message to the page when the API returns an error
 * 
 * @param {Object} theError - The error object from the API
 */
function renderError(theError) {
  const h2 = document.createElement("h2");
  h2.textContent = `ERROR: ${theError.Error}`;
  document.getElementById("search").insertAdjacentElement("beforebegin", h2);
}
