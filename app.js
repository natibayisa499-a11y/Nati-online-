
const ADMIN_USER = "Nati";
const ADMIN_PASS = "CHANGE_YOUR_ADMIN_PASSWORD";

// DATABASE FOR BOOKS
const DB_NAME = "OromiaLibraryDB";
const STORE_NAME = "books";

let db;

// Open database
const request = indexedDB.open(DB_NAME, 1);

request.onupgradeneeded = function (event) {
  db = event.target.result;

  if (!db.objectStoreNames.contains(STORE_NAME)) {
    db.createObjectStore(STORE_NAME, {
      keyPath: "id",
      autoIncrement: true
    });
  }
};

request.onsuccess = function (event) {
  db = event.target.result;
  displayBooks();
};

request.onerror = function () {
  alert("Database error. Please reload the website.");
};

// ADMIN ELEMENTS
const adminOpen = document.getElementById("adminOpen");
const adminModal = document.getElementById("adminModal");
const closeModal = document.getElementById("close");
const loginButton = document.getElementById("loginButton");
const adminUser = document.getElementById("adminUser");
const adminPass = document.getElementById("adminPass");
const adminError = document.getElementById("adminError");
const adminPanel = document.getElementById("adminPanel");
const logout = document.getElementById("logout");

// OPEN ADMIN LOGIN
adminOpen.onclick = function () {
  adminModal.classList.remove("hidden");
};

// CLOSE ADMIN LOGIN
closeModal.onclick = function () {
  adminModal.classList.add("hidden");
};

// ADMIN LOGIN
loginButton.onclick = function () {
  if (
    adminUser.value === ADMIN_USER &&
    adminPass.value === ADMIN_PASS
  ) {
    adminModal.classList.add("hidden");
    adminPanel.classList.remove("hidden");
    adminOpen.classList.add("hidden");
    adminError.textContent = "";
    alert("Admin login successful!");
  } else {
    adminError.textContent = "Incorrect username or password!";
  }
};

// ADMIN LOGOUT
logout.onclick = function () {
  adminPanel.classList.add("hidden");
  adminOpen.classList.remove("hidden");
  adminUser.value = "";
  adminPass.value = "";
};

// UPLOAD BOOK
const bookForm = document.getElementById("bookForm");

bookForm.onsubmit = function (event) {
  event.preventDefault();

  const title = document.getElementById("bookTitle").value.trim();
  const subject = document.getElementById("bookSubject").value;
  const grade = document.getElementById("bookGrade").value;
  const description =
    document.getElementById("bookDescription").value.trim();
  const file = document.getElementById("bookFile").files[0];
  const uploadMessage = document.getElementById("uploadMessage");

  if (!file || file.type !== "application/pdf") {
    uploadMessage.textContent = "Please select a PDF book.";
    return;
  }

  const book = {
    title: title,
    subject: subject,
    grade: grade,
    description: description,
    file: file,
    date: new Date().toLocaleDateString()
  };

  const transaction = db.transaction(STORE_NAME, "readwrite");
  const store = transaction.objectStore(STORE_NAME);
  store.add(book);

  transaction.oncomplete = function () {
    uploadMessage.textContent = "Book uploaded successfully!";
    bookForm.reset();
    displayBooks();
  };

  transaction.onerror = function () {
    uploadMessage.textContent = "Upload failed. Try again.";
  };
};

// DISPLAY BOOKS
function displayBooks() {
  if (!db) return;

  const bookList = document.getElementById("bookList");

  const search = document.getElementById("search");
  const gradeFilter = document.getElementById("grade");
  const subjectFilter = document.getElementById("subject");

  const transaction = db.transaction(STORE_NAME, "readonly");
  const store = transaction.objectStore(STORE_NAME);
  const request = store.getAll();

  request.onsuccess = function () {
    const books = request.result;

    const searchText = search.value.toLowerCase();
    const selectedGrade = gradeFilter.value;
    const selectedSubject = subjectFilter.value;

    bookList.innerHTML = "";

    const filteredBooks = books.filter(function (book) {
      return (
        book.title.toLowerCase().includes(searchText) &&
        (!selectedGrade || book.grade === selectedGrade) &&
        (!selectedSubject || book.subject === selectedSubject)
      );
    });

    if (filteredBooks.length === 0) {
      bookList.innerHTML =
        "<p>No books found. Admin can upload PDF books.</p>";
      return;
    }

    filteredBooks.forEach(function (book) {
      const card = document.createElement("div");
      card.className = "book";

      const cover = document.createElement("div");
      cover.className = "book-cover";
      cover.textContent = "📚";

      const info = document.createElement("div");
      info.className = "book-info";

      const title = document.createElement("h3");
      title.textContent = book.title;

      const subject = document.createElement("p");
      subject.textContent = "Subject: " + book.subject;

      const grade = document.createElement("p");
      grade.textContent = "Grade: " + book.grade;

      const description = document.createElement("p");
      description.textContent = book.description || "School book";

      const readButton = document.createElement("button");
      readButton.className = "btn";
      readButton.textContent = "Read PDF";

      readButton.onclick = function () {
        const fileURL = URL.createObjectURL(book.file);
        window.open(fileURL, "_blank");
      };

      info.appendChild(title);
      info.appendChild(subject);
      info.appendChild(grade);
      info.appendChild(description);
      info.appendChild(readButton);

      card.appendChild(cover);
      card.appendChild(info);

      bookList.appendChild(card);
    });
  };
}

// SEARCH AND FILTER
document.getElementById("search").addEventListener(
  "input",
  displayBooks
);

document.getElementById("grade").addEventListener(
  "change",
  displayBooks
);

document.getElementById("subject").addEventListener(
  "change",
  displayBooks
);

// SUBJECT CARDS
document.querySelectorAll(".subject-card").forEach(function (card) {
  card.onclick = function () {
    const subject = card.dataset.subject;

    document.getElementById("subject").value = subject;

    document.getElementById("library").scrollIntoView({
      behavior: "smooth"
    });

    displayBooks();
  };
});

// USER SIGN UP AND LOGIN
const userLogin = document.getElementById("userLogin");
const userSignUp = document.getElementById("userSignUp");

const userName = document.getElementById("userName");
const userPassword = document.getElementById("userPassword");

const newUserName = document.getElementById("newUserName");
const newUserPassword = document.getElementById("newUserPassword");

const userMessage = document.getElementById("userMessage");
const signUpMessage = document.getElementById("signUpMessage");

// USER ACCOUNT STORAGE
function getUsers() {
  return JSON.parse(localStorage.getItem("libraryUsers") || "{}");
}

// HASH PASSWORD
async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(hash))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

// USER SIGN UP
userSignUp.onclick = async function () {
  const username = newUserName.value.trim();
  const password = newUserPassword.value;

  if (username.length < 3 || password.length < 6) {
    signUpMessage.textContent =
      "Username must have 3 characters and password 6 characters.";
    return;
  }

  const users = getUsers();
  const key = username.toLowerCase();

  if (users[key]) {
    signUpMessage.textContent =
      "Username already exists. Choose another.";
    return;
  }

  users[key] = {
    username: username,
    passwordHash: await hashPassword(password)
  };

  localStorage.setItem("libraryUsers", JSON.stringify(users));

  signUpMessage.textContent =
    "Account created successfully! You can now login.";

  newUserName.value = "";
  newUserPassword.value = "";
};

// USER LOGIN
userLogin.onclick = async function () {
  const username = userName.value.trim();
  const password = userPassword.value;

  const users = getUsers();
  const user = users[username.toLowerCase()];

  if (!user || user.passwordHash !== await hashPassword(password)) {
    userMessage.textContent = "Incorrect username or password.";
    return;
  }

  sessionStorage.setItem("libraryLoggedIn", user.username);

  userMessage.textContent =
    "Welcome " + user.username + "! Login successful.";

  userName.value = "";
  userPassword.value = "";

  let userLogout = document.getElementById("userLogout");

  if (!userLogout) {
    userLogout = document.createElement("button");
    userLogout.id = "userLogout";
    userLogout.className = "btn red";
    userLogout.textContent = "User Logout";

    document.getElementById("user").appendChild(userLogout);
  }

  userLogout.onclick = function () {
    sessionStorage.removeItem("libraryLoggedIn");
    userMessage.textContent = "You have logged out.";
    userLogout.remove();
  };
};
