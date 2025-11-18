const admin = require("firebase-admin");

// Get the service account key from the GitHub secret.
// This is a secure way to use credentials in GitHub Actions.
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function sendReminders() {
  const now = new Date();
  // Look for reminders in the next 15 minutes to align with the schedule
  const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60 * 1000);

  console.log(`Running check at ${now.toISOString()}. Looking for reminders until ${fifteenMinutesFromNow.toISOString()}.`);

  const query = db.collection("tasks")
    .where("remindAt", ">=", now)
    .where("remindAt", "<=", fifteenMinutesFromNow)
    .where("notified", "==", false);

  const snapshots = await query.get();

  if (snapshots.empty) {
    console.log("No upcoming reminders found.");
    return;
  }

  const promises = [];
  snapshots.forEach((doc) => {
    const task = doc.data();
    if (!task.fcmToken) {
      console.log(`Skipping task "${task.title}" because it has no FCM token.`);
      return;
    }

    const payload = {
      notification: {
        title: "Task Reminder!",
        body: task.title,
        icon: "/favicon.ico", // This should be a URL to an icon on your hosted site
      },
    };

    const sendPromise = admin.messaging().sendToDevice(task.fcmToken, payload);
    promises.push(sendPromise);

    const updatePromise = doc.ref.update({ notified: true });
    promises.push(updatePromise);

    console.log(`Notification queued for task: "${task.title}"`);
  });

  await Promise.all(promises);
  console.log(`Processed ${snapshots.size} reminders.`);
}

sendReminders().catch(error => {
  console.error("Error sending reminders:", error);
  process.exit(1);
});
