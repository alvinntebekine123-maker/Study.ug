// STUDYUG APPLICATION

const pages = document.querySelectorAll(".page");

function showPage(pageId) {
    pages.forEach(page => page.classList.add("hidden"));

    document.getElementById(pageId).classList.remove("hidden");

    window.scrollTo(0, 0);
}

// WELCOME MUSIC AND VOICE

document.getElementById("enterBtn").addEventListener("click", () => {

    document.getElementById("welcomeScreen").classList.add("hidden");

    document.getElementById("app").classList.remove("hidden");

    showPage("home");

    // Soft piano sound using Web Audio API
    try {
        const AudioContext =
            window.AudioContext || window.webkitAudioContext;

        const audio = new AudioContext();

        const notes = [261.63, 329.63, 392.00, 329.63];

        notes.forEach((frequency, index) => {
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = frequency;

            gain.gain.setValueAtTime(0.08, audio.currentTime + index);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audio.currentTime + index + 1
            );

            oscillator.connect(gain);
            gain.connect(audio.destination);

            oscillator.start(audio.currentTime + index);
            oscillator.stop(audio.currentTime + index + 1);
        });

    } catch (error) {
        console.log("Audio unavailable");
    }

    // Welcome voice
    if ("speechSynthesis" in window) {
        const speech = new SpeechSynthesisUtterance(
            "Welcome to Study Uganda. We are happy to have you. Choose your subject and start studying."
        );

        speech.rate = 0.9;
        speech.pitch = 1;

        speechSynthesis.speak(speech);
    }

});

// REGISTRATION FIELDS

const role = document.getElementById("role");

role.addEventListener("change", () => {

    document.getElementById("studentFields")
        .classList.toggle("hidden", role.value !== "Student");

    document.getElementById("teacherFields")
        .classList.toggle("hidden", role.value !== "Teacher");

});

// CLASSES FOR EACH LEVEL

const classes = {
    "Primary": ["P.1", "P.2", "P.3", "P.4", "P.5", "P.6", "P.7"],

    "O-Level": ["S.1", "S.2", "S.3", "S.4"],

    "A-Level": ["S.5", "S.6"],

    "Technical / Vocational": [
        "Certificate 1",
        "Certificate 2",
        "Diploma 1",
        "Diploma 2"
    ],

    "Business / Institution": [
        "Certificate",
        "Diploma"
    ],

    "University": [
        "Year 1",
        "Year 2",
        "Year 3",
        "Year 4"
    ]
};

document.getElementById("level").addEventListener("change", function() {

    const classSelect = document.getElementById("studentClass");

    classSelect.innerHTML = '<option value="">Choose class</option>';

    const selectedClasses = classes[this.value] || [];

    selectedClasses.forEach(item => {
        const option = document.createElement("option");

        option.value = item;
        option.textContent = item;

        classSelect.appendChild(option);
    });

});

// DEMO REGISTRATION

document.getElementById("registerForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("fullName").value.trim();
    const password = document.getElementById("password").value;
    const selectedRole = role.value;

    if (selectedRole === "Student" &&
        (!document.getElementById("level").value ||
         !document.getElementById("studentClass").value)) {

        alert("Please select your level and class.");
        return;
    }

    if (selectedRole === "Teacher" &&
        (!document.getElementById("teacherSubject").value.trim() ||
         !document.getElementById("schoolName").value.trim())) {

        alert("Please enter your subject and school name.");
        return;
    }

    if (!crypto.subtle) {
        alert("Secure password hashing is unavailable in this browser.");
        return;
    }

    const accounts = JSON.parse(
        localStorage.getItem("studyUgAccounts") || "[]"
    );

    if (accounts.some(account =>
        account.name.toLowerCase() === name.toLowerCase()
    )) {
        alert("This name is already registered on this device.");
        return;
    }

    const salt = crypto.getRandomValues(new Uint8Array(16));

    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt: salt,
        iterations: 100000,
        hash: "SHA-256"
    }, key, 256);

    const toHex = bytes =>
        Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");

    const account = {
        name,
        role: selectedRole,
        country: document.getElementById("country").value,
        salt: toHex(salt),
        passwordHash: toHex(new Uint8Array(hash))
    };

    accounts.push(account);

    localStorage.setItem("studyUgAccounts", JSON.stringify(accounts));

    document.getElementById("registerMessage").textContent =
        "Account created on this device! You can now log in.";

    this.reset();

    document.getElementById("studentFields").classList.add("hidden");
    document.getElementById("teacherFields").classList.add("hidden");

});

// DEMO LOGIN

document.getElementById("loginForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("loginName").value.trim();
    const password = document.getElementById("loginPassword").value;

    const accounts = JSON.parse(
        localStorage.getItem("studyUgAccounts") || "[]"
    );

    const account = accounts.find(user =>
        user.name.toLowerCase() === name.toLowerCase()
    );

    if (!account) {
        document.getElementById("loginMessage").textContent =
            "Account not found. Please register first.";
        return;
    }

    const fromHex = hex =>
        new Uint8Array(hex.match(/.{2}/g).map(b => parseInt(b, 16)));

    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt: fromHex(account.salt),
        iterations: 100000,
        hash: "SHA-256"
    }, key, 256);

    const hashHex = Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

    if (hashHex !== account.passwordHash) {
        document.getElementById("loginMessage").textContent =
            "Incorrect password.";
        return;
    }

    sessionStorage.setItem("studyUgLoggedIn", account.name);

    document.getElementById("loginMessage").textContent =
        "Welcome " + account.name + "! Login successful.";

    alert("Welcome to StudyUg, " + account.name + "!");

    showPage("home");

});

// YOUTUBE LESSON SEARCH

function searchVideo() {

    const topic = document.getElementById("videoTopic").value.trim();

    if (!topic) {
        alert("Please enter a lesson topic.");
        return;
    }

    const url = "https://www.youtube.com/results?search_query=" +
        encodeURIComponent(topic + " educational lesson");

    document.getElementById("videoResults").innerHTML =
        '<p>Opening YouTube lessons...</p>';

    window.open(url, "_blank");
}

// PDF UPLOAD - LOCAL DEMO

function uploadPaper() {

    const input = document.getElementById("pdfUpload");

    const file = input.files[0];

    if (!file) {
        alert("Please select a PDF file.");
        return;
    }

    if (file.type !== "application/pdf") {
        alert("Only PDF files are allowed.");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("Please select a PDF smaller than 10 MB.");
        return;
    }

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;
    link.target = "_blank";
    link.textContent = "📄 " + file.name;

    link.style.display = "block";
    link.style.margin = "12px 0";

    document.getElementById("paperList").appendChild(link);

    alert("PDF added to the local demo!");

    input.value = "";
}