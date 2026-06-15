// ===== MEMORY =====
let userName = localStorage.getItem("chatName") || "";
let lastIntent = "";

// ===== AUTO OPEN =====
window.onload = () => {
setTimeout(() => {
if(!localStorage.getItem("chatOpened")){
toggleChat();
addMessage("Hey ☕ Welcome to Caffique! I can help you with menu, orders or anything 😊","bot");
showQuickOptions();
localStorage.setItem("chatOpened", "true");
}
}, 2000);
};

// ===== TOGGLE =====
function toggleChat(){
document.getElementById("chatbot").classList.toggle("hidden");
}

// ===== SEND =====
function sendMessage(){
const input = document.getElementById("chatInput");
const text = input.value.trim();

if(!text) return;

addMessage(text,"user");
input.value = "";

showTyping();
setTimeout(()=>reply(text),700);
}

// ===== ADD MESSAGE =====
function addMessage(text,type){
const body = document.getElementById("chatBody");

const div = document.createElement("div");
div.className = "msg " + type;
div.innerText = text;

body.appendChild(div);
body.scrollTop = body.scrollHeight;
}

// ===== TYPING =====
function showTyping(){
const body = document.getElementById("chatBody");

const typing = document.createElement("div");
typing.className = "msg bot typing";
typing.innerText = "Typing...";
typing.id = "typing";

body.appendChild(typing);
}

function removeTyping(){
const t = document.getElementById("typing");
if(t) t.remove();
}

// ===== QUICK BUTTONS =====
function showQuickOptions(){
const body = document.getElementById("chatBody");

const div = document.createElement("div");
div.className = "quick-box";

div.innerHTML = `
<button onclick="quick('menu')">☕ Menu</button>
<button onclick="quick('recommend')">⭐ Recommend</button>
<button onclick="quick('track order')">📦 Track Order</button>
<button onclick="quick('help')">❓ Help</button>
`;

body.appendChild(div);
body.scrollTop = body.scrollHeight;
}

function quick(text){
addMessage(text,"user");
showTyping();
setTimeout(()=>reply(text),600);
}

// ===== TEXT HELPERS =====
function cleanText(text){
return text.toLowerCase().replace(/[^\w\s]/gi, '');
}

function isSimilar(input, word){
input = cleanText(input);
word = cleanText(word);
return input.includes(word) || word.includes(input);
}



// ===== AI CORE =====
function reply(text){

removeTyping();

let msg = cleanText(text);

// ===== NORMALIZE =====
msg = msg.replace("cofee","coffee")
         .replace("expresso","espresso");

// ===== YES / MORE HANDLING (🔥 THIS FIXES YOUR ISSUE)
if(msg === "yes" || msg === "more" || msg === "ok"){

if(lastIntent === "coffee"){
addMessage("We have Espresso (strong), Latte (smooth), Cappuccino (balanced) ☕ What do you prefer?","bot");
return;
}

if(lastIntent === "recommend"){
addMessage("If you want something sweet → Latte ☕\nIf strong → Espresso 🔥","bot");
return;
}

if(lastIntent === "order"){
addMessage("You can track your order or place a new one ☕","bot");
return;
}

addMessage("Sure 😊 Tell me what you need help with — menu, order, or anything!","bot");
return;
}

// ===== GREETING =====
if(msg.match(/hi|hello|hey/)){
addMessage("Hey ☕ Welcome to Caffique! What can I help you with?","bot");
showQuickOptions();
return;
}

// ===== COFFEE INTENT =====
if(msg.includes("coffee")){
lastIntent = "coffee";
addMessage("Do you prefer strong, smooth or something sweet? ☕","bot");
return;
}

// ===== FOLLOW-UP BASED ON CONTEXT
if(lastIntent === "coffee"){

if(msg.includes("strong")){
addMessage("Go for Espresso 🔥 Strong and bold!","bot");
return;
}

if(msg.includes("smooth")){
addMessage("Latte is perfect ☕ Smooth and creamy!","bot");
return;
}

if(msg.includes("balanced")){
addMessage("Cappuccino is best ☕ Perfect balance!","bot");
return;
}

// If unclear
addMessage("Got it ☕ Would you like strong, smooth or balanced?","bot");
return;
}

// ===== RECOMMEND =====
if(msg.includes("recommend") || msg.includes("best")){
lastIntent = "recommend";
addMessage("I can suggest based on your taste ☕ Do you like strong or smooth?","bot");
return;
}

// ===== ORDER =====
if(msg.includes("order") || msg.includes("track")){
lastIntent = "order";

const id = localStorage.getItem("lastOrder");

if(!id){
addMessage("I couldn’t find your order 😅 Want to place one?","bot");
return;
}

fetch("/api/order/status/"+id)
.then(res=>res.json())
.then(data=>{
addMessage("Your order is: " + data.status + " ☕","bot");
});

return;
}

// ===== TIME =====
if(msg.includes("time") || msg.includes("long")){
addMessage("Your order takes around 10–15 minutes ☕","bot");
return;
}

// ===== RESERVATION =====
if(msg.includes("reserve")){
addMessage("You can reserve a table from reservation page 📅","bot");
return;
}

// ===== HELP =====
if(msg.includes("help")){
addMessage("I can help with menu, orders, recommendations ☕ What do you need?","bot");
showQuickOptions();
return;
}
// ===== HUMAN RESPONSES (IMPORTANT) =====
if(msg === "ok" || msg === "okay"){
addMessage("Great ☕ Let me know if you need anything else!","bot");
lastIntent = "";
return;
}

if(msg.includes("thank")){
addMessage("You're welcome ☕😊 Happy to help!","bot");
lastIntent = "";
return;
}

if(msg.includes("bye") || msg.includes("goodbye")){
addMessage("Goodbye ☕ Have a great day!","bot");
lastIntent = "";
return;
}

if(msg.includes("when") && msg.includes("order")){
addMessage("Your order will be ready in around 10–15 minutes ☕","bot");
return;
}

if(msg.includes("how long")){
addMessage("Usually it takes 10–15 minutes depending on rush ☕","bot");
return;
}

if(msg.includes("late") || msg.includes("delay")){
addMessage("Sorry for the delay 😅 We’re preparing your order as fast as possible!","bot");
return;
}

if(msg.includes("is my order ready")){
addMessage("Let me check that for you ☕","bot");

const id = localStorage.getItem("lastOrder");

if(id){
fetch("/api/order/status/"+id)
.then(res=>res.json())
.then(data=>{
addMessage("Current status: " + data.status + " ☕","bot");
});
}else{
addMessage("I couldn't find your order 😅","bot");
}

return;
}

if(msg.includes("payment") || msg.includes("pay")){
addMessage("We accept UPI, debit/credit cards and cash 💳","bot");
return;
}

if(msg.includes("online payment")){
addMessage("Yes ☕ You can pay online using UPI or cards","bot");
return;
}
if(msg.includes("where are you") || msg.includes("location")){
addMessage("We are located in Mumbai ☕ Visit us anytime!","bot");
return;
}

if(msg.includes("open") || msg.includes("timing")){
addMessage("We are open from 9 AM to 11 PM ☕","bot");
return;
}
if(msg.includes("table") || msg.includes("reservation")){
addMessage("You can reserve a table from our reservation page 📅","bot");
return;
}
if(msg.includes("add to cart")){
addMessage("Just click on the coffee item and press 'Add to Cart' ☕","bot");
return;
}

if(msg.includes("checkout")){
addMessage("Go to cart and click checkout to place your order 🛒","bot");
return;
}
if(msg.includes("what do you have")){
addMessage("We serve Espresso, Latte, Cappuccino, Mocha, Cortado ☕","bot");
return;
}

if(msg.includes("cheap") || msg.includes("low price")){
addMessage("Americano and Espresso are budget-friendly options ☕","bot");
return;
}
if(msg.includes("good") || msg.includes("nice")){
addMessage("Glad you liked it ☕😊","bot");
return;
}

if(msg.includes("bad") || msg.includes("not good")){
addMessage("Sorry about that 😔 We’ll improve your experience!","bot");
return;
}
if(msg.includes("confused")){
addMessage("No worries ☕ Do you want help with menu, order or recommendation?","bot");
return;
}

if(msg.includes("what should i do")){
addMessage("You can explore menu, place an order or track your order ☕","bot");
return;
}
if(msg.includes("what did i order") || msg.includes("my items")){
addMessage("You can check your order details in the cart or order page 🛒","bot");
return;
}

if(msg.includes("change order")){
addMessage("You can modify your order before checkout 🛒 After placing, changes are not allowed.","bot");
return;
}
if(msg.includes("cancel order")){
addMessage("Order cancellation depends on preparation status ☕ Please contact support or act quickly after placing order.","bot");
return;
}
if(msg.includes("custom") || msg.includes("without sugar") || msg.includes("less sugar")){
addMessage("Yes ☕ You can customize your coffee (sugar, milk, etc.) while ordering!","bot");
return;
}
if(msg.includes("cold coffee") || msg.includes("iced")){
addMessage("Yes ❄️ We also serve cold coffee options!","bot");
return;
}

if(msg.includes("hot coffee")){
addMessage("All our coffees are available hot ☕ Freshly prepared!","bot");
return;
}
if(msg.includes("for friends") || msg.includes("group")){
addMessage("For groups ☕ Cappuccino and Latte are great choices!","bot");
return;
}
if(msg.includes("wifi")){
addMessage("Yes ☕ Free WiFi available for customers!","bot");
return;
}

if(msg.includes("sit") || msg.includes("work")){
addMessage("You can relax, work or enjoy coffee ☕ We have a cozy ambience!","bot");
return;
}


// ===== DEFAULT SMART FALLBACK
const smartReplies = [
"I understand ☕ Can you tell me a bit more?",
"Got it 😊 Are you asking about coffee, orders or something else?",
"I’m here to help ☕ Try asking in another way!",
"Let’s solve it together ☕ What exactly do you need?"
];

addMessage(smartReplies[Math.floor(Math.random()*smartReplies.length)],"bot");

}
