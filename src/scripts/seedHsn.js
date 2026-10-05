// src/scripts/seedHsn.js
const mongoose = require("mongoose");
const HsnCode = require("../models/hsnCode");
require("dotenv").config();

const rows = [
  ["Synthetic Cut & Polished Stone", "7104", 0.25],
  ["CUT & POLISHED DIAMOND", "71023910", 1.5],
  ["CUT & POLISHED LAB GROWN DIAMOND", "71049120", 1.5],
  ["ROUGH DIAMOND (UNWORKED OR SIMPLY SAWN INDUSTRIAL DIAMOND)", "71042110", 3],
  ["NON INDUSTRIAL ROUGH DIAMOND", "71042120", 3],
  ["LAB GROWN ROUGH DIAMOND", "71042900", 3],
  ["JEWELLERY WITH FILIGREE WORK", "71131110", 3],
  ["PLAIN SILVER JEWELLERY", "71131141", 3],
  ["SILVER JEWELLERY STUDDED WITH PEARL", "71131142", 3],
  ["SILVER JEWELLERY STUDDED WITH NATURAL DIAMOND", "71131143", 3],
  ["SILVER JEWELLERY STUDDED WITH LAB GROWN DIAMOND", "71131144", 3],
  ["SILVER JEWELLERY PARTS", "71131190", 3],
  ["PLAIN GOLD JEWELLERY", "71131911", 3],
  ["GOLD JEWELLERY STUDDED WITH NATURAL DIAMOND", "71131913", 3],
  ["GOLD JEWELLERY STUDDED WITH PEARLS", "71131912", 3],
  ["GOLD JEWELLERY STUDDED WITH LAB GROWN DIAMOND", "71131914", 3],
  ["GOLD JEWELLERY STUDDED WITH PRECIOUS AND SEMI PRECIOUS STONES", "71131915", 3],
  ["OTHERS", "71131919", 3],
  ["PLATINUM JEWELLERY PLAIN", "71131921", 3],
  ["PLATINUM JEWELLERY STUDDED WITH PEARLS", "71131922", 3],
  ["PLATINUM JEWELLERY STUDDED WITH NATURAL DIAMOND", "71131923", 3],
  ["PLATINUM JEWELLERY STUDDED WITH LAB GROWN DIAMOND", "71131924", 3],
  ["PARTS", "71131960", 3],
  ["TANZANITE", "71039952", 1.5],
  ["RUBY", "71039110", 1.5],
  ["SAPPHIRE", "71039120", 1.5],
  ["EMERALDS", "71039130", 1.5],
  ["IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)", "71179010", 3],
  ["SEMI PRECIOUS STONES", "71031029", 0.25],
  ["LABOUR", "998898", 5],
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  let count = 0;

  for (const [name, code, gstRate] of rows) {
    await HsnCode.updateOne(
      { name: name.toUpperCase() },
      { name, code, gstRate, isActive: true },
      { upsert: true },
    );
    count++;
  }

  console.log(`Seed done. ${count} HSN entries added/updated.`);
  process.exit(0);
}

seed();