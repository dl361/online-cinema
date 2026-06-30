const currentUser = localStorage.getItem("currentUser");
const userNameEl  = document.getElementById("userName");
const logoutBtn   = document.getElementById("logoutBtn");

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

document.getElementById("registerForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    if (!username || !password) {
        alert("Введіть логін та пароль!");
        return;
    }

    if (password.length < 4) {
        alert("Пароль має бути не менше 4 символів!");
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.error || "Помилка реєстрації!");
            return;
        }

        alert("Реєстрація успішна! Тепер увійдіть.");
        window.location.href = "login.html";

    } catch (err) {
        alert("Помилка з'єднання з сервером!");
        console.error(err);
    }
});