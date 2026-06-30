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

document.getElementById("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!username || !password) {
        alert("Введіть логін та пароль!");
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.error || "Помилка входу!");
            return;
        }

        localStorage.setItem("currentUser", data.username);
        localStorage.setItem("currentUserId", data.id);

        alert("Вхід успішний!");
        window.location.href = "index.html";

    } catch (err) {
        alert("Помилка з'єднання з сервером!");
        console.error(err);
    }
});
