
const channelID = "3616775";
const readAPIKey = "GQ4UU1ALX43J9J7R";

google.charts.load("current", {
    packages: ["corechart"]
});

function updateStatus(temperature) {

    const status = document.getElementById("status");
    const temperatureElement = document.getElementById("temperature");

    if (temperature < 30) {
        status.textContent = "Sauna on kylmä";
        temperatureElement.className = "green";
    }
    else if (temperature < 60) {
        status.textContent = "Sauna lämpenee";
        temperatureElement.className = "yellow";
    }
    else if (temperature <= 80) {
        status.textContent = "Sauna on kuuma";
        temperatureElement.className = "red";
    }
    else {
        status.textContent = "Sauna on erittäin kuuma";
        temperatureElement.className = "red blinking";
    }
}


function updateConnectionStatus(timestamp) {

    const element = document.getElementById("connectionStatus");

    const age = (Date.now() - timestamp.getTime()) / 1000;

    if (age < 60) {
        element.textContent = "● Mittaus ajantasalla";
        element.className = "green";
    }
    else if (age <= 120) {
        element.textContent = "● Mittaus viivästynyt";
        element.className = "yellow";
    }
    else {
        element.textContent = "● Mittauslaite ei lähetä dataa";
        element.className = "red";
    }
}


async function fetchTemperature() {

    const url = `https://api.thingspeak.com/channels/${channelID}/feeds/last.json?api_key=${readAPIKey}`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Tietojen hakeminen epäonnistui");
        }

        const data = await response.json();

        console.log(data);

        const temperature = parseFloat(data.field1);
        const timestamp = new Date(data.created_at);

        updateConnectionStatus(timestamp);

        document.getElementById("temperature").textContent =
            temperature.toLocaleString("fi-FI", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1
            }) + " °C";

        updateStatus(temperature);

        document.getElementById("lastUpdate").textContent =
            "Viimeisin mittaus: " +
            timestamp.toLocaleDateString("fi-FI") + " klo " +
            timestamp.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });

    } catch (error) {
        console.error(error);

        document.getElementById("temperature").textContent =
            "Mittausdataa ei saatavilla";
        
        document.getElementById("status").textContent = "";
        document.getElementById("temperature").className = "";

        document.getElementById("connectionStatus").textContent =
            "● Mittausdataa ei voitu hakea";

        document.getElementById("connectionStatus").className = "red";
    }
}


async function fetchHistory() {

    const url = `https://api.thingspeak.com/channels/${channelID}/feeds.json?api_key=${readAPIKey}&results=100`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Mittaushistorian hakeminen epäonnistui");
        }

        const data = await response.json();

        const chartData = new google.visualization.DataTable();

        chartData.addColumn("datetime", "Aika");
        chartData.addColumn("number", "Lämpötila");

        data.feeds.forEach(feed => {

            const time = new Date(feed.created_at);
            const temperature = parseFloat(feed.field1);

            if (Number.isFinite(temperature)) {
                chartData.addRow([time, temperature]);
            }
        });

        
        const options = {
            backgroundColor: "#292420",

            legend: {
                position: "none"
            },

            colors: ["#ff795c"],

            chartArea: {
                left: 55,
                right: 20,
                top: 20,
                bottom: 55
            },

            hAxis: {
                title: "Aika",
                format: "HH:mm",

                textStyle: {
                    color: "#b9aaa0"
                },

                titleTextStyle: {
                    color: "#d4ae8a",
                    italic: false
                },

                gridlines: {
                    color: "#3d342d"
                },

                minorGridlines: {
                    color: "transparent"
                },

                baselineColor: "#65564a"
            },

            vAxis: {
                title: "Lämpötila (°C)",

                textStyle: {
                    color: "#b9aaa0"
                },

                titleTextStyle: {
                    color: "#d4ae8a",
                    italic: false
                },

                gridlines: {
                    color: "#3d342d"
                },

                minorGridlines: {
                    color: "transparent"
                },

                baselineColor: "#65564a"
            },

            pointSize: 2,
            lineWidth: 3
        };


        const chart = new google.visualization.LineChart(
            document.getElementById("temperatureChart")
        );

        chart.draw(chartData, options);

    } catch (error) {
        console.error(error);
    }
}



async function fetchLastHeating() {

    const url = `https://api.thingspeak.com/channels/${channelID}/fields/2/last.json?api_key=${readAPIKey}`;

    const element = document.getElementById("lastHeating");

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Tietojen hakeminen epäonnistui");
        }

        const data = await response.json();

        if (data && parseFloat(data.field2) > 60 && data.created_at) {

            const timestamp = new Date(data.created_at);

            element.textContent =
                timestamp.toLocaleDateString("fi-FI") + " klo " +
                timestamp.toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit"
                });

        } else {
            element.textContent =
                "Lämmityskertaa ei löytynyt";
        }

    } catch (error) {
        console.error(error);
        element.textContent = "Tietoa ei saatavilla";
    }
}


fetchTemperature();

setInterval(fetchTemperature, 20000);

google.charts.setOnLoadCallback(() => {
    fetchHistory();
    setInterval(fetchHistory, 20000);
});

fetchLastHeating();

setInterval(fetchLastHeating, 60000);