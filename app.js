
const ADMIN_USER = "admin";
const ADMIN_PASS = "Library@123";

let books = [];

const $ = id => document.getElementById(id);

const DB_NAME = "OromiaLibraryDB";
const STORE = "books";

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, {
        keyPath: "id",
        autoIncrement: true
      });
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getBooks() {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, "readonly")
      .objectStore(STORE).getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveBook(book) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, "readwrite")
      .objectStore(STORE).add(book);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function renderBooks() {
  const list = $("bookList");
  const search = $("search").value.toLowerCase();
  const grade = $("grade").value;
  const subject = $("subject").value;

  list.innerHTML = "";

  const filtered = books.filter(book =>
    book.title.toLowerCase().includes(search) &&
    (!grade || book.grade === grade) &&
    (!subject || book.subject === subject)
  );

  if (!filtered.length) {
    list.innerHTML =
      "<p>No books found. Admin can upload books to the library.</p>";
    return;
  }

  filtered.forEach(book => {
    const card = document.createElement("div");
    card.className = "book";

    const cover = document.createElement("div");
    cover.className = "book-cover";

    const icon = document.createElement("div");
    icon.className = "book-icon";
    icon.textContent = "📘";

    const title = document.createElement("h3");
    title.textContent = book.title;

    cover.append(icon, title);

    const info = document.createElement("div");
    info.className = "book-info";

    const subjectText = document.createElement("p");
    subjectText.textContent = "📚 " + book.subject;

    const gradeText = document.createElement("p");
    gradeText.textContent = "🎓 Grade " + book.grade;

    const desc = document.createElement("p");
    desc.textContent = book.description || "School learning resource";

    const link = document.createElement("a");
    link.href = URL.createObjectURL(book.file);
    link.download = book.filename;
    link.target = "_blank";
    link.textContent = "📥 Read / Download PDF";

    info.append(subjectText, gradeText, desc, link);
    card.append(cover, info);
    list.appendChild(card);
  });
}

$("adminOpen").addEventListener("click", () => {
  $("adminModal").classList.remove("hidden");
});

$("close").addEventListener("click", () => {
  $("adminModal").classList.add("hidden");
});

$("loginButton").addEventListener("click", () => {
  const user = $("adminUser").value;
  const pass = $("adminPass").value;

  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    $("adminModal").classList.add("hidden");
    $("adminPanel").classList.remove("hidden");
    $("adminError").textContent = "";
    $("admin").scrollIntoView();
  } else {
    $("adminError").textContent =
      "Username ykn password sirrii miti!";
  }
});

$("logout").addEventListener("click", () => {
  $("adminPanel").classList.add("hidden");
});

$("bookForm").addEventListener("submit", async e => {
  e.preventDefault();

  const file = $("bookFile").files[0];

  if (!file || file.type !== "application/pdf") {
    $("uploadMessage").textContent = "PDF file qofa filadhu!";
    return;
  }

  const book = {
    title: $("bookTitle").value.trim(),
    subject: $("bookSubject").value,
    grade: $("bookGrade").value,
    description: $("bookDescription").value.trim(),
    filename: file.name,
    file: file
  };

  try {
    await saveBook(book);
    books = await getBooks();
    renderBooks();

    $("uploadMessage").textContent =
      "Book uploaded successfully!";

    $("bookForm").reset();
  } catch (error) {
    $("uploadMessage").textContent =
      "Upload failed. Try a smaller PDF.";
  }
});

$("search").addEventListener("input", renderBooks);
$("grade").addEventListener("change", renderBooks);
$("subject").addEventListener("change", renderBooks);

document.querySelectorAll(".subject-card").forEach(button => {
  button.addEventListener("click", () => {
    $("subject").value = button.dataset.subject;
    $("library").scrollIntoView();
    renderBooks();
  });
});

(async function start() {
  try {
    books = await getBooks();
    renderBooks();
  } catch (error) {
    $("bookList").textContent = "Library loading error.";
  }
})();

