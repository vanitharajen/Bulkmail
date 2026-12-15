require("dotenv").config();
const express = require("express");
const cors = require("cors");
//const nodemailer = require("nodemailer");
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
//const credential = mongoose.model("credential", {}, "Bulkmail");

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

// Send mail API using Brevo
app.post("/sendmail", async function (req, res) {

    const msg = req.body.msg;
    const emailList = req.body.emailList;
    const subject = req.body.subject || "A message from Bulkmail App";

    try {

        if (!msg || !emailList || emailList.length === 0) {
            return res.status(400).send(false);
        }

        // Send emails one by one using Brevo API
        for (let i = 0; i < emailList.length; i++) {

            const response = await fetch("https://api.brevo.com/v3/smtp/email", {
                method: "POST",
                headers: {
                    "accept": "application/json",
                    "api-key": process.env.BREVO_API_KEY,
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    sender: {
                        name: "BulkMail",
                        email: process.env.BREVO_SENDER_EMAIL
                    },
                    to: [
                        { email: emailList[i] }
                    ],
                    subject: subject,
                    textContent: msg
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                console.log("Brevo API error:", response.status, errorData);
                throw new Error("Brevo email sending failed");
            }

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