var campaignsData = {
    water: {
        category: "Water Project",
        title: "Clean Water for Rural Schools",
        subtitle: "Safe drinking water and hygiene education for rural school children.",
        image: "https://images.pexels.com/photos/1367276/pexels-photo-1367276.jpeg?auto=compress&cs=tinysrgb&w=800",
        description: "Many rural schools lack reliable access to clean water, forcing students to miss classes due to waterborne illness or long walks to fetch water. This campaign installs solar-powered water filtration systems and handwashing stations.",
        raised: "$37,500",
        goal: "Goal: $50,000",
        percent: "75%",
        target: "18 rural primary schools (~4,200 students).",
        includes: "Solar-powered pumps, multi-stage bio-sand filters, storage tanks, and student hygiene training.",
        status: "13 of 18 school water stations installed and actively serving students.",
        donateUrl: "donate.html?campaign=water"
    },
    digital: {
        category: "Education",
        title: "Digital Classrooms Initiative",
        subtitle: "Modern learning tools and teacher training for rural study hubs.",
        image: "https://images.pexels.com/photos/159844/cellular-education-classroom-159844.jpeg?auto=compress&cs=tinysrgb&w=800",
        description: "Students in underserved areas benefit greatly when classrooms have digital learning resources. This campaign equips community learning centers with learning tablets, connectivity, and structured digital lessons.",
        raised: "$13,500",
        goal: "Goal: $30,000",
        percent: "45%",
        target: "10 community learning centers and 35 local teachers.",
        includes: "Durable learning tablets, offline/online STEM and literacy software, charging stations, and teacher workshops.",
        status: "First 4 learning hubs are active; additional tablets are being prepared for deployment.",
        donateUrl: "donate.html?campaign=digital"
    },
    food: {
        category: "Nutrition",
        title: "Emergency Food Assistance",
        subtitle: "Immediate relief kits and long-term recovery support for families.",
        image: "https://images.pexels.com/photos/6646917/pexels-photo-6646917.jpeg?auto=compress&cs=tinysrgb&w=800",
        description: "Drought and seasonal food shortages put vulnerable families at immediate risk. This campaign provides emergency food packages alongside seeds and tools so households can recover sustainably.",
        raised: "$45,000",
        goal: "Goal: $50,000",
        percent: "90%",
        target: "650 households affected by drought and food insecurity.",
        includes: "Rice, lentils, cooking oil, nutrition packs, and drought-resilient crop seeds.",
        status: "90% funded with relief distributions ongoing across 6 communities.",
        donateUrl: "donate.html?campaign=food"
    }
};

window.addEventListener("load", function () {
    var params = new URLSearchParams(window.location.search);
    var id = params.get("id");
    var data = campaignsData[id] || campaignsData.water;

    document.title = data.title + " - HopeCambo";
    document.getElementById("detail-category").textContent = data.category;
    document.getElementById("detail-title").textContent = data.title;
    document.getElementById("detail-subtitle").textContent = data.subtitle;

    var img = document.getElementById("detail-image");
    img.src = data.image;
    img.alt = data.title;

    document.getElementById("detail-description").textContent = data.description;
    document.getElementById("detail-progress-bar").style.width = data.percent;
    document.getElementById("detail-raised").textContent = data.raised;
    document.getElementById("detail-goal").textContent = data.goal;
    document.getElementById("detail-target").textContent = data.target;
    document.getElementById("detail-includes").textContent = data.includes;
    document.getElementById("detail-status").textContent = data.status;
    document.getElementById("detail-donate-btn").href = data.donateUrl;
});