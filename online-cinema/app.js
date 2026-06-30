const container   = document.getElementById("moviesContainer");
const searchInput = document.getElementById("searchInput");
const userNameEl  = document.getElementById("userName");
const logoutBtn   = document.getElementById("logoutBtn");

let allMovies = [];

const currentUser = localStorage.getItem("currentUser");
if (currentUser) {
    userNameEl.textContent = currentUser;
    logoutBtn.style.display = "inline-block";
} else {
    userNameEl.textContent = "Гість";
    logoutBtn.style.display = "none";
}

logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("currentUserId");
    window.location.href = "index.html";
});

function renderMovieCard(movie, index) {
    const rating = movie.avg_rating || movie.base_rating;
    const card = document.createElement("div");
    card.className = "movie-card";
    card.innerHTML = `
        <img src="${movie.poster_url}" alt="${movie.title}">
        <div class="overlay">
            <h3>${movie.title}</h3>
            <p>⭐ ${rating}</p>
        </div>
    `;
    card.addEventListener("click", () => {
        window.location.href = `movie.html?id=${movie.id}`;
    });
    container.appendChild(card);
    setTimeout(() => card.classList.add("show"), index * 100);
}

async function loadMovies() {
    try {
        const response = await fetch("http://localhost:3000/api/movies");
        allMovies = await response.json();
        container.innerHTML = "";
        allMovies.forEach((movie, index) => renderMovieCard(movie, index));
    } catch (err) {
        container.innerHTML = "<p>Помилка завантаження фільмів. Перевірте чи запущений сервер.</p>";
        console.error(err);
    }
}

searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase();
    container.innerHTML = "";
    allMovies
        .filter(m => m.title.toLowerCase().includes(query))
        .forEach((movie, index) => renderMovieCard(movie, index));
});

loadMovies();