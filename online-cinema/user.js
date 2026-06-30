document.addEventListener("DOMContentLoaded", () => {
    const userInfo = document.getElementById("userInfo");
    const currentUser = localStorage.getItem("currentUser");

    if (currentUser) {
        userInfo.textContent = `Привіт, ${currentUser}!`;
    } else {
        userInfo.textContent = `Гість`;
    }
});

document.addEventListener("DOMContentLoaded", () => {
    const userName = document.getElementById("userName");
    const logoutBtn = document.getElementById("logoutBtn");
    const currentUser = localStorage.getItem("currentUser");

    if (currentUser) {
        userName.textContent = currentUser;
        logoutBtn.style.display = "inline-block";
    } else {
        userName.textContent = "Гість";
        logoutBtn.style.display = "none";
    }

    logoutBtn.addEventListener("click", () => {
        localStorage.removeItem("currentUser");
        window.location.href = "index.html";
    });
});
