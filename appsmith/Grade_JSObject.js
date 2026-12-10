export default {
  // KBTU rules (same as src/rules.js in the code version)
  MAX: { att1: 30, att2: 30, final: 40 },
  NAMES: { att1: "Attestation 1", att2: "Attestation 2", final: "Final exam" },
  SCALE: [["A",95,4.0],["A-",90,3.67],["B+",85,3.33],["B",80,3.0],["B-",75,2.67],["C+",70,2.33],
          ["C",65,2.0],["C-",60,1.67],["D+",55,1.33],["D",50,1.0],["F",0,0]],

  r1(x) { return Math.round(x * 10) / 10; },

  parse(raw, field, required, errors) {
    const text = String(raw ?? "").trim();
    if (text === "") { if (required) errors.push(this.NAMES[field] + " is required."); return null; }
    if (/^-\d/.test(text)) { errors.push(this.NAMES[field] + " must be from 0 to " + this.MAX[field] + "."); return null; }
    if (!/^\d{1,3}([.,]\d)?$/.test(text)) { errors.push(this.NAMES[field] + " must be a number like 25 or 25.5."); return null; }
    const v = Number(text.replace(",", "."));
    if (v > this.MAX[field]) { errors.push(this.NAMES[field] + " must be from 0 to " + this.MAX[field] + "."); return null; }
    return v;
  },

  letter(total) { return this.SCALE.find(s => total >= s[1]); },

  calc(a1, a2, fin, target) {
    const errors = [];
    const att1 = this.parse(a1, "att1", true, errors);
    const att2 = this.parse(a2, "att2", true, errors);
    const final = this.parse(fin, "final", false, errors);
    const tgt = String(target ?? "").trim();
    const finalBad = String(fin ?? "").trim() !== "" && final === null;
    if (tgt === "" && final === null && !finalBad) errors.push("Target grade is required.");
    else if (tgt !== "" && !this.SCALE.some(s => s[0] === tgt && s[0] !== "F")) errors.push("Choose a target grade from the list.");
    if (errors.length) return "ERRORS: " + errors.join(" | ");
    target = tgt;
    const adm = this.r1(att1 + att2);
    if (adm < 29.5) return "F, retake (summer term): not admitted to the final, attestations " + adm + " / 60, at least 29.5 needed.";
    if (final === null) {
      const min = this.SCALE.find(s => s[0] === target)[1];
      const need = this.r1(Math.max(19.5, min - adm));
      if (need > 40) return target + " is not possible any more. Best possible with 40 / 40: " + this.letter(this.r1(adm + 40))[0] + ".";
      return "You need at least " + need + " / 40 on the final for " + target + ".";
    }
    const total = this.r1(adm + final);
    if (final < 9.5) return "F, retake (summer term): the final is below 9.5 / 40 (total " + total + ").";
    if (final < 19.5) return "FX, final exam re-sit: the final is below 19.5 / 40 (total " + total + ").";
    const s = this.letter(total);
    return "Total " + total + " / 100: " + s[0] + " (GPA " + s[2].toFixed(2) + ").";
  },

  run() {
    const text = this.calc(inp_att1.text, inp_att2.text, inp_final.text, sel_target.selectedOptionValue);
    storeValue("result", text);
    return text;
  }
}
