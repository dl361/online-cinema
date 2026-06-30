const urlParams  = new URLSearchParams(window.location.search);
const movieId    = Number(urlParams.get("id"));
const currentUser = localStorage.getItem("currentUser");
const container  = document.getElementById("moviePage");
const reviewsList = document.getElementById("reviewsList");
const addReviewBtn = document.getElementById("addReview");
const reviewInput  = document.getElementById("reviewText");

let userRating = 0;

async function loadMovie() {
    try {
        const res = await fetch(`http://localhost:3000/api/movies/${movieId}`);
        if (!res.ok) {
            container.innerHTML = "<h2>Фільм не знайдено</h2>";
            return;
        }
        const movie = await res.json();
        renderMovie(movie);
        await loadUserRating();
        await loadReviews();
    } catch (err) {
        container.innerHTML = "<p>Помилка завантаження. Перевірте чи запущений сервер.</p>";
        console.error(err);
    }
}

function renderMovie(movie) {
    const avg = movie.avg_rating || movie.base_rating || "—";
    const votes = movie.votes_count || 0;

    container.innerHTML = `
        <img class="movie-poster" src="${movie.poster_url}" alt="${movie.title}">
        <div class="movie-details">
            <h2>${movie.title}</h2>
            <div class="movie-rating">
                Середня оцінка: ⭐ <span id="avgRating">${avg}</span>
                (<span id="votesCount">${votes}</span> голосів)
            </div>
            <div class="user-rating">
                <h3>Ваша оцінка:</h3>
                <div class="stars" id="stars"></div>
                <button id="resetRating" class="reset-btn">Скинути оцінку</button>
            </div>
            <p>${movie.description || ""}</p>
            <a class="back-btn" href="index.html">← Повернутись назад</a>
        </div>
    `;

    renderStars();

    document.getElementById("resetRating").addEventListener("click", resetRating);
}

function renderStars() {
    const starsContainer = document.getElementById("stars");
    starsContainer.innerHTML = "";

    for (let i = 1; i <= 5; i++) {
        const star = document.createElement("span");
        star.textContent = "★";
        star.dataset.value = i;
        starsContainer.appendChild(star);
    }

    highlightStars(userRating);

    starsContainer.addEventListener("click", async (e) => {
        if (e.target.tagName !== "SPAN") return;

        if (!currentUser) {
            alert("Увійдіть щоб поставити оцінку!");
            return;
        }

        const value = Number(e.target.dataset.value);
        userRating = value;
        highlightStars(value);

        try {
            await fetch("http://localhost:3000/api/ratings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: currentUser,
                    movie_id: movieId,
                    score: value
                })
            });
            await refreshRating();
        } catch (err) {
            console.error(err);
        }
    });
}

function highlightStars(rating) {
    const stars = document.querySelectorAll("#stars span");
    stars.forEach(star => {
        star.classList.toggle("active", Number(star.dataset.value) <= rating);
    });
}

async function loadUserRating() {
    if (!currentUser) return;
    try {
        const res = await fetch(`http://localhost:3000/api/ratings/${movieId}/${currentUser}`);
        const data = await res.json();
        userRating = data.score || 0;
        highlightStars(userRating);
    } catch (err) {
        console.error(err);
    }
}

async function resetRating() {
    if (!currentUser) {
        alert("Увійдіть щоб скинути оцінку!");
        return;
    }
    try {
        await fetch("http://localhost:3000/api/ratings", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: currentUser, movie_id: movieId })
        });
        userRating = 0;
        highlightStars(0);
        await refreshRating();
    } catch (err) {
        console.error(err);
    }
}

async function refreshRating() {
    try {
        const res = await fetch(`http://localhost:3000/api/movies/${movieId}`);
        const movie = await res.json();
        document.getElementById("avgRating").textContent = movie.avg_rating || "—";
        document.getElementById("votesCount").textContent = movie.votes_count || 0;
    } catch (err) {
        console.error(err);
    }
}

async function loadReviews() {
    try {
        const res = await fetch(`http://localhost:3000/api/reviews/${movieId}`);
        const reviews = await res.json();
        renderReviews(reviews);
    } catch (err) {
        console.error(err);
    }
}

function renderReviews(reviews) {
    reviewsList.innerHTML = "";

    if (reviews.length === 0) {
        reviewsList.innerHTML = "<p>Відгуків ще немає. Будьте першим!</p>";
        return;
    }

    reviews.forEach(r => {
        const div = document.createElement("div");
        div.classList.add("review");
        const date = new Date(r.created_at).toLocaleString("uk-UA");

        div.innerHTML = `
            <div class="review-author">${r.username} — <span class="date">${date}</span></div>
            <div class="review-text">${r.text}</div>
            <div class="review-actions">
                <span class="like-btn" data-id="${r.id}">👍</span>
                <span class="like-count">${r.likes || 0}</span>
                <span class="dislike-btn" data-id="${r.id}">👎</span>
                <span class="dislike-count">${r.dislikes || 0}</span>
                ${r.username === currentUser
                    ? `<span class="delete-btn" data-id="${r.id}">Видалити</span>`
                    : ""}
            </div>
        `;
        reviewsList.appendChild(div);
    });

    document.querySelectorAll(".like-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (!currentUser) { alert("Увійдіть щоб ставити лайки!"); return; }
            await sendReaction(btn.dataset.id, true);
        });
    });

    document.querySelectorAll(".dislike-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (!currentUser) { alert("Увійдіть щоб ставити дизлайки!"); return; }
            await sendReaction(btn.dataset.id, false);
        });
    });

    document.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (!confirm("Видалити відгук?")) return;
            try {
                await fetch(`http://localhost:3000/api/reviews/${btn.dataset.id}`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: currentUser })
                });
                await loadReviews();
            } catch (err) {
                console.error(err);
            }
        });
    });
}

async function sendReaction(reviewId, isLike) {
    try {
        await fetch("http://localhost:3000/api/reactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: currentUser,
                review_id: reviewId,
                is_like: isLike
            })
        });
        await loadReviews();
    } catch (err) {
        console.error(err);
    }
}

addReviewBtn.addEventListener("click", async () => {
    if (!currentUser) {
        alert("Увійдіть щоб залишити відгук!");
        return;
    }

    const text = reviewInput.value.trim();
    if (!text) {
        alert("Введіть текст відгуку!");
        return;
    }

    try {
        const res = await fetch("http://localhost:3000/api/reviews", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: currentUser,
                movie_id: movieId,
                text
            })
        });

        const data = await res.json();
        if (!res.ok) {
            alert(data.error || "Помилка!");
            return;
        }

        reviewInput.value = "";
        await loadReviews();
    } catch (err) {
        console.error(err);
    }
});

loadMovie();

