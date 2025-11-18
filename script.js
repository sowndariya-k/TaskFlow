import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, updateProfile, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { getFirestore, collection, onSnapshot, where, addDoc, serverTimestamp, updateDoc, doc, deleteDoc, getDocs, writeBatch } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";
import { getMessaging, getToken, onMessage } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-messaging.js";

document.addEventListener("DOMContentLoaded", () => {
  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBkpXQTYamQK-xUc9c1JFlaEim0rrcpUj8",
    authDomain: "taskflow-747ab.firebaseapp.com",
    projectId: "taskflow-747ab",
    storageBucket: "taskflow-747ab.firebasestorage.app",
    messagingSenderId: "793666381277",
    appId: "1:793666381277:web:edfd81ca7914aca47bc234",
    measurementId: "G-JHKDBS9TVG"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const messaging = getMessaging(app);
  let currentUser = null;

  // DOM Elements
  const loginSection = document.getElementById("login-section");
  const signupSection = document.getElementById("signup-section");
  const todoSection = document.getElementById("todo-section");

  const signupNameInput = document.getElementById("signupNameInput");
  const signupEmailInput = document.getElementById("signupEmailInput");
  const signupPasswordInput = document.getElementById("signupPasswordInput");
  const getStartedBtn = document.getElementById("getStartedBtn");

  const showLoginLink = document.getElementById("showLoginLink");
  const showSignupLink = document.getElementById("showSignupLink");
  const emailInput = document.getElementById("emailInput");
  const passwordInput = document.getElementById("passwordInput");
  const emailSignInBtn = document.getElementById("emailSignInBtn");
  const googleSignInBtn = document.getElementById("googleSignInBtn");
  const logoutButton = document.getElementById("logoutButton");
  const userDisplayName = document.getElementById("userDisplayName");

  const todoInput = document.getElementById("todoInput");
  const addTodoForm = document.getElementById("add-todo-form");
  const reminderTimeInput = document.getElementById("reminderTimeInput");
  const todoList = document.getElementById("todoList");
  const deleteButton = document.getElementById("deleteButton");
  const todoCount = document.getElementById("todoCount");
  const completeCount = document.getElementById("completeCount");
  const incompleteCount = document.getElementById("incompleteCount");

  // --- NOTIFICATION ---
  const notificationContainer = document.getElementById("notification-container");

  function showNotification(message, isError = false) {
    const notification = document.createElement("div");
    notification.className = "notification";
    notification.textContent = message;

    // Use danger gradient for errors, success for success
    notification.style.background = isError ? "var(--danger-gradient)" : "var(--primary-gradient)";

    notificationContainer.appendChild(notification);

    // Animate in
    setTimeout(() => {
      notification.classList.add("show");
    }, 10); // Small delay to allow transition

    // Animate out and remove after 5 seconds
    setTimeout(() => {
      notification.classList.remove("show");
      notification.addEventListener('transitionend', () => notification.remove());
    }, 5000);
  }

  // This flag helps us differentiate a fresh login from a remembered session.

  // --- AUTHENTICATION ---

  // Listen for auth state changes
  onAuthStateChanged(auth, (user) => {
    if (user) {
      // User is signed in, show the app.
      showTodoScreen();
    } else {
      // User is signed out, show login screen
      currentUser = null;
      showSignupScreen();
      todoSection.style.display = "none";
      todoList.innerHTML = "";
      updateCounts(0, 0);
    }
  });

  function showScreen(screenId) {
    // Hide all sections first
    signupSection.style.display = "none";
    loginSection.style.display = "none";
    todoSection.style.display = "none";

    // Show the requested section
    const section = document.getElementById(screenId);
    if (section) {
      section.style.display = screenId === 'todo-section' ? 'block' : 'flex';
    }
  }

  function showTodoScreen() {
    showScreen("todo-section");
    currentUser = auth.currentUser;
    userDisplayName.textContent = `Welcome, ${currentUser.displayName || currentUser.email}`;
    fetchTodos();
    setupFCM(); // Initialize Firebase Cloud Messaging
  }

  // View switcher event listeners
  showLoginLink.addEventListener("click", (e) => { e.preventDefault(); showScreen("login-section"); });
  showSignupLink.addEventListener("click", (e) => { e.preventDefault(); showScreen("signup-section"); });


  // Sign in with Google
  googleSignInBtn.addEventListener("click", () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider)
      .catch((error) => {
        console.error("Google Sign-In Error:", error);
        showNotification(`Error: ${error.message}`, true);
      });
  });

  // Get Started (Sign up with email link)
  getStartedBtn.addEventListener("click", () => {
    const name = signupNameInput.value.trim();
    const email = signupEmailInput.value.trim();
    const password = signupPasswordInput.value;

    if (!name || !email || !password) {
      showNotification("Please fill out all fields.", true);
      return;
    }

    createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        // Signed in, now update the profile with the name
        return updateProfile(userCredential.user, {
          displayName: name,
        });
      })
      .catch((error) => {
        handleAuthError(error);
      });
  });

  // Reusable function to handle different authentication errors
  function handleAuthError(error) {
    let message = "An unknown error occurred.";
    switch (error.code) {
      case 'auth/email-already-in-use':
        message = "This email address is already in use by another account.";
        break;
      case 'auth/invalid-email':
        message = "The email address is not valid.";
        break;
      case 'auth/weak-password':
        message = "The password is too weak. It must be at least 6 characters long.";
        break;
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        message = "Invalid email or password. Please try again.";
        break;
      default:
        message = error.message; // Fallback to the default Firebase message
    }
    showNotification(message, true);
  }

  // Sign in with Email Link
  emailSignInBtn.addEventListener("click", () => {
    const email = emailInput.value;
    const password = passwordInput.value;

    if (!email || !password) {
      showNotification("Please enter both email and password.", true);
      return;
    }

    signInWithEmailAndPassword(auth, email, password)
      .catch((error) => {
          handleAuthError(error);
        });
  });

  // Logout
  logoutButton.addEventListener("click", () => {
    signOut(auth);
  });

  // --- FIREBASE CLOUD MESSAGING (FCM) ---

  function setupFCM() {
    // 1. REGISTER THE SERVICE WORKER
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/firebase-messaging-sw.js')
        .then(function(registration) {
          console.log('Service Worker registered with scope:', registration.scope);
        }).catch(function(err) {
          console.log('Service worker registration failed:', err);
        });
    }

    // 2. REQUEST PERMISSION
    // Request permission to receive notifications
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        console.log("Notification permission granted.");
        getFCMToken();
      } else {
        console.log("Unable to get permission to notify.");
      }
    });

    // Handle incoming messages. Called when a message is received while the app is in the foreground.
    onMessage(messaging, (payload) => {
      console.log("Message received in foreground.", payload);
      const notificationTitle = payload.notification.title;
      const notificationOptions = {
        body: payload.notification.body,
        icon: '/favicon.ico' // Use a valid icon from your project
      };

      // Display the notification
      new Notification(notificationTitle, notificationOptions);
    });
  }

  function getFCMToken() {
    // Get registration token. Initially this makes a network call, once retrieved
    // subsequent calls to getToken will return from cache.
    return new Promise((resolve, reject) => {
      getToken(messaging, { vapidKey: "BGeTXe2kowBzxAnsbXMfUxUme-9jiIxD0IJNbdtHyyhK2drFLsgVBYKDS6b3X5pORJeYGZPicQHZ9iCMQirL5Ps" }).then((currentToken) => {
        if (currentToken) {
          console.log("FCM Token:", currentToken);
          // TODO: Send this token to your server and associate it with the current user.
          resolve(currentToken);
        } else {
          // Show permission request UI
          console.log("No registration token available. Request permission to generate one.");
          resolve(null);
        }
      }).catch((err) => {
        console.log("An error occurred while retrieving token. ", err);
        reject(err);
      });
    });
  }
  // --- FIRESTORE TODOs ---

  const tasksCollection = collection(db, "tasks");

  // Fetch Todos for the current user
  const fetchTodos = () => {
    if (!currentUser) return;

    const q = where("userId", "==", currentUser.uid);
    onSnapshot(q, (snapshot) => {
        todoList.innerHTML = "";
        let todos = [];
        snapshot.forEach((doc) => {
          todos.push({ id: doc.id, ...doc.data() });
        });
        renderTodos(todos);
      });
  };

  // Render Todos to the list
  const renderTodos = (todos) => {
    todoList.innerHTML = "";
    let completed = 0;
    // Sort todos: incomplete first, then by creation date
    todos.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed - b.completed;
      if (a.createdAt && b.createdAt) return b.createdAt.toMillis() - a.createdAt.toMillis(); // Firestore Timestamps
      return 0;
    });

    todos.forEach((todo) => {
      const li = document.createElement("li");
      let reminderHtml = '';
      if (todo.remindAt) {
        // Convert Firestore Timestamp to a readable format
        const reminderDate = todo.remindAt.toDate();
        const formattedDate = reminderDate.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        reminderHtml = `<span class="todo-reminder">⏰ ${formattedDate}</span>`;
      }

      li.innerHTML = `
        <div class="todo-content">
            <input type="checkbox" ${todo.completed ? "checked" : ""}>
            <span class="todo-text ${todo.completed ? "completed" : ""}">${todo.title}</span>
        </div>
        <div class="todo-actions">
            ${reminderHtml}<button class="delete-todo">×</button></div>
      `;
      li.dataset.id = todo.id;
      if (todo.completed) completed++;

      // Toggle complete
      li.querySelector('input[type="checkbox"]').addEventListener("change", (e) => {
        updateDoc(doc(db, "tasks", todo.id), { completed: e.target.checked });
      });

      // Delete todo
      li.querySelector(".delete-todo").addEventListener("click", () => {
        deleteDoc(doc(db, "tasks", todo.id));
      });

      todoList.appendChild(li);
    });
    updateCounts(todos.length, completed);
  };

  // Add a new todo
  const addTodo = async () => {
    const title = todoInput.value.trim();
    const reminderTime = reminderTimeInput.value;

    if (title && currentUser) {
      try {
        const newTodo = {
          title: title,
          completed: false,
          createdAt: serverTimestamp(),
          userId: currentUser.uid,
          notified: false,
        };

        // If a reminder is set, get the FCM token and save it with the task
        if (reminderTime) {
          const token = await getFCMToken();
          if (token) {
            newTodo.remindAt = new Date(reminderTime);
            newTodo.fcmToken = token; // Save token for the notification function
          } else {
            console.log("Cannot set reminder without notification permission and token.");
          }
        }

        await addDoc(tasksCollection, newTodo);
        todoInput.value = "";
        reminderTimeInput.value = "";
      } catch (error) {
        console.error("Error adding todo:", error);
        showNotification("Failed to add task. Please try again.", true);
      }
    }
  };

  // Listen for the form submission instead of multiple click/keypress events
  addTodoForm.addEventListener("submit", (e) => {
    e.preventDefault(); // Prevent the form from reloading the page
    addTodo();
  });
  // Delete all todos
  deleteButton.addEventListener("click", async () => {
    if (!currentUser) return;
    if (!confirm("Are you sure you want to delete ALL tasks? This cannot be undone.")) return;

    try {
      const q = where("userId", "==", currentUser.uid);
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        showNotification("There are no tasks to delete.");
        return;
      }

      const batch = writeBatch(db);
      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      showNotification("All tasks have been deleted successfully.");
    } catch (error) {
      console.error("Error deleting all tasks:", error);
      showNotification("An error occurred while deleting tasks.", true);
    }
  });

  // Update counts
  const updateCounts = (total, completed) => {
    todoCount.textContent = total;
    completeCount.textContent = completed;
    incompleteCount.textContent = total - completed;
  };
});
