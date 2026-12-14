require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");

const app = express();

app.use(express.json());
app.use(cors());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
.then(function () {
    console.log("Connected to DB");

app.listen(process.env.PORT || 5000, function () {
    console.log("Server started...");
});
})
.catch(function (error) {
    console.log("Not connected to DB:", error);
});

// Credential collection
const credential = mongoose.model("credential", {}, "Bulkmail");

// Email history collection
const EmailHistory = mongoose.model("EmailHistory", {
    subject: String,
    message: String,
    recipients: [String],
    status: String,
    sentAt: {
        type: Date,
        default: Date.now
    }
});

// Send mail API
app.post("/sendmail", async function (req, res) {

    const msg = req.body.msg;
    const emailList = req.body.emailList;
    const subject = req.body.subject || "A message from Bulkmail App";

    try {

        // Get Gmail credentials from MongoDB
        const data = await credential.find();

        if (data.length === 0) {
            return res.status(400).send(false);
        }

        // Create transporter
        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: data[0].toJSON().user,
                pass: data[0].toJSON().pass
            }
        });

        // Send emails one by one
        for (let i = 0; i < emailList.length; i++) {

            await transporter.sendMail({
                from: data[0].toJSON().user,
                to: emailList[i],
                subject: subject,
                text: msg
            });

            console.log("Email sent to: " + emailList[i]);
        }

        // Save successful history
        await EmailHistory.create({
            subject: subject,
            message: msg,
            recipients: emailList,
            status: "Success"
        });

        res.send(true);

    }
    catch (error) {

        console.log("Email sending error:", error);

        // Save failed history
        try {

            await EmailHistory.create({
                subject: subject,
                message: msg,
                recipients: emailList || [],
                status: "Failed"
            });

        }
        catch (historyError) {
            console.log("History saving failed:", historyError);
        }

        res.status(500).send(false);
    }

});
app.get("/history", function(req, res) {
    EmailHistory.find()
    .sort({ sentAt: -1 })
    .then(function(data) {
        res.send(data);
    })
    .catch(function(error) {
        console.log(error);
        res.status(500).send("Error fetching history");
    });
});