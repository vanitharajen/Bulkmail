
import { useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx";

function App() {

    const [msg, setmsg] = useState("");
    const [status, setstatus] = useState(false);
    const [emailList, setEmailList] = useState([]);
    const [history, setHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);

    const API_URL = "https://bulkmail-backend-ojaa.onrender.com";

    function handlemsg(evt) {
        setmsg(evt.target.value);
    }

    function handlefile(event) {

        const file = event.target.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = function(event) {

            const data = event.target.result;
            const workbook = XLSX.read(data, { type: "array" });
            const sheetName = workbook.SheetNames[0];
            const workSheet = workbook.Sheets[sheetName];

            const emailList = XLSX.utils.sheet_to_json(
                workSheet,
                { header: "A" }
            );

            const totalmail = emailList.map(function(item) {
                return item.A;
            }).filter(Boolean);

            setEmailList(totalmail);
        };

        reader.readAsArrayBuffer(file);
    }

    function getHistory() {

        axios.get(API_URL + "/history")
        .then(function(response) {
            setHistory(response.data);
        })
        .catch(function(error) {
            console.log(error);
        });

    }

    function send() {

        if (!msg.trim() || emailList.length === 0) {
            alert("Please enter a message and upload an Excel file.");
            return;
        }

        setstatus(true);

        axios.post(API_URL + "/sendmail", {
            msg: msg,
            emailList: emailList
        })
        .then(function(data) {

            if (data.data === true) {
                alert("Email sent successfully");
            }
            else {
                alert("Sending failed");
            }

            setstatus(false);

            if (showHistory) {
                getHistory();
            }

        })
        .catch(function(error) {
            console.log(error);
            setstatus(false);
            alert("Something went wrong");
        });

    }

    return (

        <div>

            <div className="bg-blue-950 text-white text-center">
                <h1 className="text-2xl font-medium px-5 py-3">
                    BulkMail
                </h1>
            </div>

            <div className="bg-blue-800 text-white text-center">
                <h1 className="font-medium px-5 py-3">
                    We can help your business sending multiple emails at once
                </h1>
            </div>

            <div className="bg-blue-600 text-white text-center">
                <h1 className="text-2xl font-medium px-5 py-3">
                    Drag and Drop
                </h1>
            </div>

            <div className="bg-blue-400 flex flex-col items-center text-black px-5 py-3">

                <textarea
                    onChange={handlemsg}
                    value={msg}
                    className="w-[80%] h-32 py-2 outline-none px-2 border border-black rounded-md bg-white"
                    placeholder="enter the email text..."
                ></textarea>

                <div className="border-2 border-dashed border-white px-4 py-4 mt-5 mb-5">

                    <input
                        type="file"
                        onChange={handlefile}
                        accept=".xlsx,.xls"
                        className="text-black file:bg-blue-950 file:text-white file:px-4 file:py-2 file:rounded-md file:border-0 file:mr-3 file:cursor-pointer"
                    />

                </div>

                <p>Total email in the file: {emailList.length}</p>

                <button
                    onClick={send}
                    disabled={status}
                    className="bg-blue-950 px-2 py-2 text-white font-medium w-fit rounded-md mt-3 cursor-pointer disabled:opacity-50"
                >
                    {status ? "sending..." : "send"}
                </button>

                <button
                    onClick={() => {
                        if (showHistory) {
                            setShowHistory(false);
                        } else {
                            setShowHistory(true);
                            getHistory();
                        }
                    }}
                    className="bg-blue-950 text-white px-4 py-2 rounded-md mt-3 cursor-pointer"
                >
                    {showHistory ? "Hide History" : "Email Sending History"}
                </button>

                {
                    showHistory && (

                        <div className="bg-white p-5 mt-5 w-full">

                            <h1 className="text-2xl font-bold text-blue-950 mb-4">
                                Email Sending History
                            </h1>

                            {
                                history.length === 0 ? (
                                    <p>No email history found.</p>
                                ) : (

                                    history.map(function(item) {

                                        return (

                                            <div
                                                key={item._id}
                                                className="border border-gray-300 p-4 mb-3 rounded-md"
                                            >

                                                <p>Subject: {item.subject}</p>
                                                <p>Message: {item.message}</p>
                                                <p>Total Recipients: {item.recipients.length}</p>
                                                <p>Status: {item.status}</p>
                                                <p>Date: {new Date(item.sentAt).toLocaleString()}</p>

                                            </div>

                                        );

                                    })

                                )
                            }

                        </div>

                    )
                }

            </div>

            <div className="bg-blue-300 text-white text-center p-8"></div>
            <div className="bg-blue-200 text-white text-center p-8"></div>

        </div>

    );

}

export default App;
