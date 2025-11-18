const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

/**
 * A scheduled function that runs every 5 minutes to check for upcoming reminders.
 * This is a free alternative to using Cloud Tasks.
 */
exports.checkReminders = functions.https.onRequest(async (req, res) => {
    const now = new Date();
    // Get the time 5 minutes from now
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

    console.log(`Running check at ${now.toISOString()}. Looking for reminders until ${fiveMinutesFromNow.toISOString()}.`);

    // Query for todos with a reminder time in the next 5 minutes
    // that have not already had their notification sent.
    const query = db.collection("tasks")
      .where("remindAt", ">=", now)
      .where("remindAt", "<=", fiveMinutesFromNow)
      .where("notified", "==", false); // Add a flag to prevent re-sending

    const snapshots = await query.get();

    if (snapshots.empty) {
      console.log("No upcoming reminders found.");
      res.status(200).send("No upcoming reminders found.");
      return;
    }

    const promises = [];
    snapshots.forEach((doc) => {
      const todo = doc.data();

      const payload = {
        notification: {
          title: "Task Reminder!",
          body: todo.title,
          icon: "/favicon.ico",
        },
      };

      // Send the notification
      const sendPromise = admin.messaging().sendToDevice(todo.fcmToken, payload);
      promises.push(sendPromise);

      // Mark the notification as sent to prevent duplicates
      const updatePromise = doc.ref.update({ notified: true });
      promises.push(updatePromise);

      console.log(`Notification queued for task: "${todo.title}"`);
    });

    await Promise.all(promises);
    console.log(`Processed ${snapshots.size} reminders.`);
    res.status(200).send(`Processed ${snapshots.size} reminders.`);
  });