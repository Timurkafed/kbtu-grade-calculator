// KBTU grading rules (from KBTU documents; check your syllabus). Data only, no logic.
export const MAX = { att1: 30, att2: 30, final: 40 };
export const ADMISSION_MIN = 29.5; // attestation 1 + 2 must be at least 29.5 of 60 to sit the final
export const FINAL_MIN = 19.5;     // final below 19.5 of 40: FX (final exam re-sit)
export const FINAL_F = 9.5;        // final below 9.5 of 40: F (retake in the summer term)

// Lowest total for each letter, best first. GPA points use the usual Kazakhstan 4.0 scale.
export const SCALE = [
  { letter: 'A', min: 95, gpa: 4.0 },
  { letter: 'A-', min: 90, gpa: 3.67 },
  { letter: 'B+', min: 85, gpa: 3.33 },
  { letter: 'B', min: 80, gpa: 3.0 },
  { letter: 'B-', min: 75, gpa: 2.67 },
  { letter: 'C+', min: 70, gpa: 2.33 },
  { letter: 'C', min: 65, gpa: 2.0 },
  { letter: 'C-', min: 60, gpa: 1.67 },
  { letter: 'D+', min: 55, gpa: 1.33 },
  { letter: 'D', min: 50, gpa: 1.0 },
  { letter: 'F', min: 0, gpa: 0 },
];

export const LETTERS = SCALE.filter((s) => s.letter !== 'F').map((s) => s.letter);
