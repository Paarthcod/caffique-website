require('dotenv').config();
console.log("THIS IS MY REAL SERVER FILE");

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const cors = require("cors");

const User = require("./models/user");
const Cart = require("./models/Cart"); // ✅ IMPORTANT
const Order = require("./models/Order");
const app = express();
const Razorpay = require("razorpay");

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "saniyaburande055@gmail.com",
    pass: "siwi zmds ibbr tmhi"
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🔥 CONNECT TO MONGODB
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected Successfully ☕"))
.catch((err) => console.log("MongoDB Error:", err));


// ================= REGISTER =================
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword
    });

    await newUser.save();

    res.status(201).json({ message: "User registered successfully ☕" });

  } catch (error) {
    console.log("Register Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
});


// ================= LOGIN =================
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    // ✅ SEND SAFE USER OBJECT
    res.status(200).json({
      message: "Login successful 🎉",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.log("Login Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

// ================= GET CART =================
app.get("/api/cart/:userId", async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.params.userId });

    if (!cart) {
      return res.json({ items: [] });
    }

    res.json(cart);

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// ================= ADD TO CART =================
app.post("/api/cart/add", async (req, res) => {
  try {
    const { userId, name, price } = req.body;

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({
        userId,
        items: [{ name, price, quantity: 1 }]
      });
    } else {
      const itemIndex = cart.items.findIndex(i => i.name === name);

      if (itemIndex > -1) {
        cart.items[itemIndex].quantity += 1;
      } else {
        cart.items.push({ name, price, quantity: 1 });
      }
    }

   await cart.save();

// ✅ VERY IMPORTANT FIX
const updatedCart = await Cart.findOne({ userId });

res.json(updatedCart);

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
});

// ================= REMOVE ITEM =================
app.post("/api/cart/remove", async (req, res) => {
  try {
    const { userId, name } = req.body;

    const cart = await Cart.findOne({ userId });

    cart.items = cart.items.filter(item => item.name !== name);

    await cart.save();

    res.json(cart);

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// ================= UPDATE QUANTITY =================
app.post("/api/cart/update", async (req, res) => {
  try {
    const { userId, name, action } = req.body;

    const cart = await Cart.findOne({ userId });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.find(i => i.name === name);
    if (!item) return res.status(404).json({ message: "Item not found" });

    if (action === "increase") {
      item.quantity += 1;
    }

    if (action === "decrease") {
      item.quantity -= 1;
      if (item.quantity <= 0) {
        cart.items = cart.items.filter(i => i.name !== name);
      }
    }

    await cart.save();
    res.json(cart);

  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// ================= CLEAR CART =================
app.delete("/api/cart/:userId", async (req, res) => {
  try {
    await Cart.findOneAndDelete({ userId: req.params.userId });
    res.json({ message: "Cart cleared" });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

app.post("/api/order/create", async (req, res) => {
  try {
    const { userId, customerName, phoneNumber, paymentMethod } = req.body;

    // 🔍 GET CART
    const cart = await Cart.findOne({ userId });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    // 💰 CALCULATE TOTAL
    let subtotal = 0;

    cart.items.forEach(item => {
      subtotal += item.price * item.quantity;
    });

    const tax = subtotal * 0.05;
    const total = subtotal + tax;

    // 🧾 CREATE ORDER
    const newOrder = new Order({
      userId,
      items: cart.items,
      subtotal,
      tax,
      total,
      customerName,
      phoneNumber,
      paymentMethod: paymentMethod || "COD",
      status: paymentMethod === "online" ? "Paid" : "Pending"
    });

    await newOrder.save();

    // 👤 GET USER EMAIL
    const user = await User.findById(userId);

    // 🧾 CREATE INVOICE HTML (🔥 CORRECT PLACE)
    const itemsHtml = cart.items.map(item => `
      <tr>
        <td>${item.name}</td>
        <td>${item.quantity}</td>
        <td>₹${item.price}</td>
        <td>₹${item.price * item.quantity}</td>
      </tr>
    `).join("");

    const invoiceHTML = `
      <div style="font-family:Poppins;padding:20px">
        <h2 style="color:#c79a5a">☕ Caffique Invoice</h2>

        <p>Hello <b>${customerName}</b>,</p>
        <p>Your order has been placed successfully!</p>

        <table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:100%">
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Price</th>
            <th>Total</th>
          </tr>
          ${itemsHtml}
        </table>

        <h3>Total: ₹${total.toFixed(2)}</h3>

        <p><b>Payment:</b> ${paymentMethod === "online" ? "Paid Online" : "Cash on Delivery"}</p>
        <p><b>Status:</b> ${paymentMethod === "online" ? "Paid" : "Pending"}</p>

        <br>
        <p>Thank you for choosing Caffique ☕</p>
      </div>
    `;

    // 📧 SEND EMAIL
    await transporter.sendMail({
      from: "Caffique <saniyaburande055@gmail.com>",
      to: user.email,
      subject: "Your Caffique Bill ☕",
      html: invoiceHTML
    });

    

    // 🧹 CLEAR CART
    await Cart.findOneAndDelete({ userId });

    

    // ✅ RESPONSE
    res.status(201).json({
      message: "Order placed successfully ☕",
      order: newOrder
    });

 console.log("✅ Email sent to:", user.email);

} catch (err) {
  console.log("❌ EMAIL ERROR:", err);
}
});

app.use(express.json());
app.use(cors());

// ================= RESERVATION ================= 



async function sendReservationEmail(data) {

  await transporter.sendMail({
    from: "Caffique <saniyaburande055@gmail.com>",
    to: data.email,
    subject: "Your Table is Booked ☕ | Caffique",
    html: `
      <div style="font-family:Arial;padding:20px">
        <h2>Table Reservation Confirmed</h2>

        <p>Hello <b>${data.name}</b>,</p>

        <p>Your table at <b>Caffique</b> has been successfully booked.</p>

        <h3>Reservation Details</h3>

        <table style="border-collapse:collapse">
          <tr>
            <td><b>Name:</b></td>
            <td>${data.name}</td>
          </tr>

          <tr>
            <td><b>Date:</b></td>
            <td>${data.date}</td>
          </tr>

          <tr>
            <td><b>Time:</b></td>
            <td>${data.time}</td>
          </tr>

          <tr>
            <td><b>Guests:</b></td>
            <td>${data.guests}</td>
          </tr>

          <tr>
            <td><b>Phone:</b></td>
            <td>${data.phone}</td>
          </tr>
        </table>

        <br>

        <p>We look forward to serving you ☕</p>

        <b>Caffique Coffee House</b>
      </div>
    `
  });

}





const bookingSchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  date: String,
  time: String,
  guests: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Booking = mongoose.model("Booking", bookingSchema);

app.post("/api/reserve", async (req, res) => {
  try {

    console.log("BODY:", req.body);

    const { name, email, phone, date, time, guests } = req.body;

    const booking = new Booking({
      name,
      email,
      phone,
      date,
      time,
      guests
    });

    await booking.save();

    console.log("Saved to Mongo");

    // send email to USER
    await transporter.sendMail({
      from: "Caffique <saniyaburande055@gmail.com>",
      to: email,
      subject: "Table Reservation Confirmed ☕",
      html: `
        <h2>Reservation Confirmed</h2>
        <p>Hello ${name},</p>
        <p>Your table at Caffique has been booked.</p>

        Date: ${date}<br>
        Time: ${time}<br>
        Guests: ${guests}<br>
        Phone: ${phone}
      `
    });

    console.log("User email sent");

    // send email to OWNER
    await transporter.sendMail({
      from: "Caffique <saniyaburande055@gmail.com>",
      to: "saniyaburande055@gmail.com",
      subject: "New Table Booking",
      html: `
        New Reservation<br><br>
        Name: ${name}<br>
        Email: ${email}<br>
        Phone: ${phone}<br>
        Date: ${date}<br>
        Time: ${time}<br>
        Guests: ${guests}
      `
    });

    console.log("Owner email sent");

    res.json({ success: true });

  } catch (error) {
    console.log("Reservation error:", error);
    res.json({ success: false });
  }
});

const razorpay = new Razorpay({
key_id: "rzp_test_SbMVOeTunyULyg",
key_secret: "F92xPcORI4s4ARFsgAlrYVwm"
});

app.post("/api/payment/create", async (req, res) => {

const { amount } = req.body;

try{

const order = await razorpay.orders.create({
amount: amount * 100,
currency: "INR"
});

res.json(order);

}catch(err){
console.log(err);
res.status(500).send("error");
}

});


app.get("/api/admin/orders", async (req,res)=>{

const orders = await Order.find().sort({createdAt:-1});

res.json(orders);

});
app.post("/api/admin/status", async (req,res)=>{

try{

const { id, status } = req.body;

console.log("UPDATE REQUEST:", id, status); // debug

const updatedOrder = await Order.findByIdAndUpdate(
  id,
  { status },
  { new: true }
);

console.log("UPDATED:", updatedOrder);

res.json({ success:true, order: updatedOrder });

}catch(err){
console.log(err);
res.status(500).json({ success:false });
}

});

app.get("/api/order/status/:id", async (req,res)=>{

try{

const order = await Order.findById(req.params.id);

if(!order){
return res.json({ status: "Pending" }); // ✅ fallback
}

// ✅ ALWAYS send status only
res.json({
status: order.status || "Pending"
});

}catch(err){
console.log(err);
res.json({ status: "Pending" });
}

});

function goToStatus(){
window.location.href = "order-status.html";
}


// 🔥 STATIC FILES (MUST BE LAST)
app.use(express.static("public"));

// START SERVER
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});

app.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body;

  console.log("CONTACT HIT");
console.log(req.body);

  try {

    await transporter.sendMail({
      from: "Caffique <saniyaburande055@gmail.com>",
      to: email,
      subject: "Caffique - Query Received ☕",
      html: `
        <h2>Hello ${name},</h2>
        <p>We have received your query:</p>
        <p><b>${message}</b></p>
        <p>We’ll get back to you shortly ☕</p>
      `
    });

    // OPTIONAL (add later after testing)
    /*
    await transporter.sendMail({
      from: "Caffique",
      to: "saniyaburande055@gmail.com",
      subject: "New Query",
      text: message
    });
    */

    res.json({ message: "Email sent successfully!" });

  } catch (err) {
  console.log("🔥 FULL ERROR:", err);   // VERY IMPORTANT
  res.status(500).json({ error: err.message });
}
});