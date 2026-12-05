import { test } from "node:test";
import assert from "node:assert/strict";
import { techTerms } from "../terms.js";
import { fold } from "../text.js";

const corpora = {
  profileFolded: fold("C++ et Python sur STM32 chez Tilia Instruments, avec FreeRTOS"),
  contextFolded: fold("Nexatek Robotics cherche du Zephyr et du ROS2")
};
const found = (text, options) => techTerms(text, corpora, options).map((item) => `${item.term}:${item.shape}:${item.where}`);

test("known technologies and names are not reported", () => {
  assert.deepEqual(found("Du C++ et du Python sur STM32 chez Tilia Instruments."), []);
});

test("a technology of the offer, absent from the profile, is located in the context", () => {
  assert.deepEqual(found("Portage vers Zephyr et ROS2."), ["Zephyr:proper:context", "ROS2:tech:context"]);
});

test("an unknown technology or proper noun is reported once", () => {
  assert.deepEqual(found("Du Rust chez Airbus, puis encore du Rust et du STM32H7."), ["Rust:proper:unknown", "Airbus:proper:unknown", "STM32H7:tech:unknown"]);
});

test("the first word of a sentence, common words, units and ordinals are ignored", () => {
  assert.deepEqual(found("Bonjour Madame. Portage en 3 jours, 12 ms puis 40 % de gain. Le 2e essai dure 5 min."), []);
  assert.deepEqual(found("Niveau Bac+5, contact par mail à a.b@exemple.example ou sur https://exemple.example/Offre."), []);
});

test("proper nouns can be left out, technologies stay", () => {
  assert.deepEqual(found("Du Rust chez Airbus avec ROS2 et STM32H7.", { proper: false }), ["ROS2:tech:context", "STM32H7:tech:unknown"]);
});

test("compound terms are resolved part by part", () => {
  assert.deepEqual(found("Du C/C++ et du Python/Rust."), ["Python/Rust:proper:unknown"]);
});

test("a number tied to a plain word is not a technology", () => {
  assert.deepEqual(found("Wrote a 12-scenario test bench, a 2-layer board and a 6-month plan."), []);
  assert.deepEqual(found("Bras 5-axes piloté en STM32H7-based design."), ["STM32H7-based:tech:unknown"]);
});

test("an elided article does not hide the term", () => {
  assert.deepEqual(found("Le portage d'Ada vers l'AUTOSAR."), ["Ada:proper:unknown", "AUTOSAR:tech:unknown"]);
});

test("the first word of each line starts a sentence", () => {
  assert.deepEqual(found("Bonjour Madame,\nCette candidature suit votre offre\nVotre équipe travaille sur STM32"), []);
  assert.deepEqual(found("Bonjour,\nje vise Cette entreprise"), ["Cette:proper:unknown"]);
});
