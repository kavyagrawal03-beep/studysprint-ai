import { ExamRecord, WorksheetRecord } from '../types/studysprint';

export interface LearningPracticeQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningTopic {
  id: string;
  studentClass: '6' | '7' | '8' | '9' | '10' | '11' | '12';
  subjectName: string;
  chapter: string;
  title: string;
  estimatedMinutes: number;
  keyPoints: string[];
  notesBody: string;
  formulas: string[];
  practice: LearningPracticeQuestion[];
}

export const LEARNING_TOPICS: LearningTopic[] = [
  {
    id: 'learn-math-fractions-6',
    studentClass: '6',
    subjectName: 'Mathematics',
    chapter: 'Fractions & Decimals',
    title: 'Fractions, Equivalent Ratios & Number Line',
    estimatedMinutes: 25,
    keyPoints: [
      'A fraction p/q represents p equal parts out of q total equal parts (q ≠ 0)',
      'Multiply or divide numerator and denominator by the same non-zero number to form equivalent fractions',
      'Compare unlike fractions by converting them to a common LCM denominator',
    ],
    notesBody:
      'Fractions bridge whole numbers and real-world measurements. Always simplify final answers by dividing numerator and denominator by their HCF (highest common factor).',
    formulas: ['Equivalent: a/b = (a×k)/(b×k)', 'Addition: a/c + b/c = (a+b)/c'],
    practice: [
      {
        id: 'q-frac6-1',
        prompt: 'Which fraction is equivalent to 3/4?',
        options: ['6/10', '9/12', '8/12', '12/15'],
        correctIndex: 1,
        explanation: 'Multiplying numerator and denominator of 3/4 by 3 gives 9/12.',
      },
    ],
  },
  {
    id: 'learn-phy-motion-7',
    studentClass: '7',
    subjectName: 'Physics',
    chapter: 'Motion & Time',
    title: 'Speed, Average Velocity & Distance-Time Graphs',
    estimatedMinutes: 25,
    keyPoints: [
      'Speed equals total distance travelled divided by total time taken',
      'SI unit of speed is metres per second (m/s); 1 m/s = 3.6 km/h',
      'A straight sloping line on a distance-time graph indicates uniform speed',
    ],
    notesBody:
      'Plotting distance on the vertical axis and time on the horizontal axis lets you visualize whether an object is stationary (flat horizontal line), moving steadily (straight diagonal), or accelerating.',
    formulas: ['Speed = Distance / Time', 'Distance = Speed × Time'],
    practice: [
      {
        id: 'q-mot7-1',
        prompt: 'A cyclist covers 36 km in 2 hours. What is the speed in km/h?',
        options: ['12 km/h', '18 km/h', '24 km/h', '72 km/h'],
        correctIndex: 1,
        explanation: 'Speed = Distance / Time = 36 / 2 = 18 km/h.',
      },
    ],
  },
  {
    id: 'learn-chem-combustion-8',
    studentClass: '8',
    subjectName: 'Chemistry',
    chapter: 'Combustion & Flame',
    title: 'Conditions for Combustion & Zones of a Flame',
    estimatedMinutes: 30,
    keyPoints: [
      'Combustion requires three essentials: fuel, oxygen (air), and ignition temperature',
      'The outermost non-luminous zone of a candle flame is the hottest due to complete combustion',
      'Ideal fuels balance high calorific value, safe storage, and minimal residue',
    ],
    notesBody:
      'Removing any one leg of the fire triangle (fuel, oxygen, or heat above ignition temperature) extinguishes fire. Incomplete combustion produces yellow soot and toxic carbon monoxide.',
    formulas: ['Calorific Value = Heat Released (kJ) / Mass of Fuel (kg)'],
    practice: [
      {
        id: 'q-comb8-1',
        prompt: 'Which zone of a candle flame is the hottest?',
        options: ['Innermost dark zone', 'Middle luminous yellow zone', 'Outermost non-luminous blue zone', 'Base wick zone'],
        correctIndex: 2,
        explanation: 'Complete combustion with ample oxygen makes the outer blue zone the hottest part.',
      },
    ],
  },
  {
    id: 'learn-math-quadratics',
    studentClass: '10',
    subjectName: 'Mathematics',
    chapter: 'Algebra',
    title: 'Quadratic Equations & Discriminant',
    estimatedMinutes: 35,
    keyPoints: [
      'Standard form: ax² + bx + c = 0 where a ≠ 0',
      'Discriminant D = b² - 4ac governs the nature of roots',
      'Sum of roots α + β = -b/a and product αβ = c/a',
    ],
    notesBody:
      'A quadratic equation is a second-degree polynomial equation in one variable. When solving ax² + bx + c = 0, first check if factorization by splitting the middle term is clean; otherwise apply the quadratic formula x = (-b ± √(b² - 4ac)) / 2a.',
    formulas: ['D = b² - 4ac', 'x = (-b ± √D) / (2a)', 'α + β = -b/a, αβ = c/a'],
    practice: [
      {
        id: 'q-quad-1',
        prompt: 'If D = b² - 4ac < 0 for a quadratic equation with real coefficients, the roots are:',
        options: ['Two distinct real roots', 'Two equal real roots', 'No real roots (complex conjugate)', 'Always zero'],
        correctIndex: 2,
        explanation: 'A negative discriminant under the square root yields non-real complex conjugate roots.',
      },
      {
        id: 'q-quad-2',
        prompt: 'For x² - 5x + 6 = 0, what is the sum of the roots?',
        options: ['-5', '5', '6', '-6'],
        correctIndex: 1,
        explanation: 'Sum of roots = -b/a = -(-5)/1 = 5.',
      },
    ],
  },
  {
    id: 'learn-math-trig',
    studentClass: '11',
    subjectName: 'Mathematics',
    chapter: 'Trigonometry',
    title: 'Trigonometric Identities & Radians',
    estimatedMinutes: 40,
    keyPoints: [
      'π radians equals 180 degrees; 1 rad ≈ 57.296°',
      'Pythagorean identities: sin²θ + cos²θ = 1, 1 + tan²θ = sec²θ',
      'Compound angle: sin(A + B) = sinA cosB + cosA sinB',
    ],
    notesBody:
      'Radians relate arc length s and radius r via θ = s/r. Using radians simplifies calculus derivatives and Taylor expansions because sin(x)/x → 1 as x → 0 in radians.',
    formulas: ['s = rθ (rad)', 'sin²θ + cos²θ = 1', 'cos(2θ) = cos²θ - sin²θ'],
    practice: [
      {
        id: 'q-trig-1',
        prompt: 'Convert 135° into radians:',
        options: ['2π/3', '3π/4', '5π/6', 'π/4'],
        correctIndex: 1,
        explanation: '135 × (π / 180) = 3π/4.',
      },
    ],
  },
  {
    id: 'learn-phy-kinematics',
    studentClass: '11',
    subjectName: 'Physics',
    chapter: 'Mechanics',
    title: 'Uniformly Accelerated Motion & Graphs',
    estimatedMinutes: 45,
    keyPoints: [
      'Slope of position-time graph gives instantaneous velocity',
      'Slope of velocity-time graph gives acceleration; area under v-t curve gives displacement',
      'Three kinematic equations apply only when acceleration a is constant',
    ],
    notesBody:
      'Always define a positive coordinate direction before substituting values into kinematic equations. Displacement is a vector (can be negative), whereas distance is scalar and non-decreasing.',
    formulas: ['v = u + at', 's = ut + ½at²', 'v² = u² + 2as'],
    practice: [
      {
        id: 'q-kin-1',
        prompt: 'A car starts from rest and accelerates uniformly at 2 m/s² for 5 s. Distance covered is:',
        options: ['10 m', '20 m', '25 m', '50 m'],
        correctIndex: 2,
        explanation: 's = 0×5 + 0.5 × 2 × 5² = 25 m.',
      },
    ],
  },
  {
    id: 'learn-phy-electricity',
    studentClass: '10',
    subjectName: 'Physics',
    chapter: 'Electricity',
    title: "Ohm's Law, Series & Parallel Circuits",
    estimatedMinutes: 30,
    keyPoints: [
      'V = IR at constant temperature for ohmic conductors',
      'Series: same current, R_eq = R₁ + R₂ + ...',
      'Parallel: same voltage, 1/R_eq = 1/R₁ + 1/R₂ + ...',
    ],
    notesBody:
      'Electrical power dissipated in a resistor can be written as P = VI = I²R = V²/R. Household appliances are wired in parallel so each receives full supply voltage and operates independently.',
    formulas: ['V = I × R', 'P = V × I = I²R', 'R_series = ΣRᵢ'],
    practice: [
      {
        id: 'q-elec-1',
        prompt: 'Two 6 Ω resistors connected in parallel have an equivalent resistance of:',
        options: ['12 Ω', '6 Ω', '3 Ω', '1.5 Ω'],
        correctIndex: 2,
        explanation: '1/R = 1/6 + 1/6 = 2/6 = 1/3, so R = 3 Ω.',
      },
    ],
  },
  {
    id: 'learn-chem-atomic',
    studentClass: '11',
    subjectName: 'Chemistry',
    chapter: 'Structure of Atom',
    title: 'Quantum Numbers & Orbital Filling',
    estimatedMinutes: 40,
    keyPoints: [
      'Principal (n), Azimuthal (l), Magnetic (m_l), Spin (m_s) describe each electron',
      'Aufbau Principle: electrons fill lowest (n + l) orbitals first',
      'Pauli Exclusion: no two electrons in an atom share all four quantum numbers',
    ],
    notesBody:
      'Hund’s Rule of Maximum Multiplicity states that degenerate orbitals (such as the three 2p orbitals) are singly occupied with parallel spins before pairing occurs.',
    formulas: ['Max electrons in shell n = 2n²', 'Orbital angular momentum = √(l(l+1)) ħ'],
    practice: [
      {
        id: 'q-chem-1',
        prompt: 'How many orbitals exist in the d-subshell (l = 2)?',
        options: ['1', '3', '5', '7'],
        correctIndex: 2,
        explanation: 'm_l takes values -2, -1, 0, +1, +2 — a total of 5 orbitals holding up to 10 electrons.',
      },
    ],
  },
  {
    id: 'learn-chem-thermo',
    studentClass: '12',
    subjectName: 'Chemistry',
    chapter: 'Thermodynamics & Kinetics',
    title: 'Gibbs Free Energy & Spontaneity',
    estimatedMinutes: 35,
    keyPoints: [
      'ΔG = ΔH - TΔS determines process spontaneity at constant T and P',
      'ΔG < 0 indicates a thermodynamically spontaneous forward reaction',
      'At equilibrium, ΔG = 0 and ΔG° = -RT ln(K)',
    ],
    notesBody:
      'A reaction with endothermic enthalpy (ΔH > 0) can still become spontaneous at high temperature if entropy increases (ΔS > 0) strongly enough that TΔS > ΔH.',
    formulas: ['ΔG = ΔH - TΔS', 'ΔG° = -RT ln(K)'],
    practice: [
      {
        id: 'q-thermo-1',
        prompt: 'A reaction is spontaneous at all temperatures when:',
        options: ['ΔH > 0, ΔS < 0', 'ΔH < 0, ΔS > 0', 'ΔH < 0, ΔS < 0', 'ΔH > 0, ΔS > 0'],
        correctIndex: 1,
        explanation: 'When ΔH < 0 and ΔS > 0, ΔG = ΔH - TΔS is always negative for any T > 0.',
      },
    ],
  },
  {
    id: 'learn-cs-arrays',
    studentClass: '11',
    subjectName: 'Computer Science',
    chapter: 'Data Structures',
    title: 'Arrays, Complexity & Binary Search',
    estimatedMinutes: 30,
    keyPoints: [
      'Contiguous memory allows O(1) random index access',
      'Binary search requires a sorted array and runs in O(log n) time',
      'Midpoint calculation mid = low + Math.floor((high - low) / 2) avoids overflow',
    ],
    notesBody:
      'Choosing the right algorithm often turns quadratic O(n²) brute force loops into linear O(n) two-pointer passes or O(n log n) sort-and-scan pipelines.',
    formulas: ['Binary Search Steps ≤ ⌊log₂(n)⌋ + 1'],
    practice: [
      {
        id: 'q-cs-1',
        prompt: 'At most how many comparisons does binary search need on a sorted array of 1024 elements?',
        options: ['10', '11', '512', '1024'],
        correctIndex: 0,
        explanation: '2¹⁰ = 1024, so binary search narrows the range to 1 element in ~10–11 steps.',
      },
    ],
  },
  {
    id: 'learn-eng-writing',
    studentClass: '9',
    subjectName: 'English',
    chapter: 'Academic Writing',
    title: 'Structured Analytical Paragraphs (PEEL)',
    estimatedMinutes: 25,
    keyPoints: [
      'Point: State the clear claim or topic sentence first',
      'Evidence: Support with a specific quote, data point, or scene',
      'Explain & Link: Analyze how evidence proves the point and connect back to thesis',
    ],
    notesBody:
      'Strong academic essays avoid plot summary by ensuring every paragraph devotes at least two sentences to analysis ("how" and "why") rather than merely stating what happened.',
    formulas: ['Paragraph = Point + Evidence + Explanation + Link'],
    practice: [
      {
        id: 'q-eng-1',
        prompt: 'In the PEEL paragraph structure, which element connects the analysis back to the main thesis?',
        options: ['Point', 'Evidence', 'Explanation', 'Link'],
        correctIndex: 3,
        explanation: 'The Link sentence ties the paragraph’s insight back to the central thesis or next idea.',
      },
    ],
  },
];

export const SAMPLE_WORKSHEETS: WorksheetRecord[] = [
  {
    id: 'ws-sample-math-1',
    title: 'Sample Worksheet: Quadratic Equations & Roots',
    subjectId: 'sub-math',
    topic: 'Quadratic Equations',
    isSample: true,
    createdAt: 1700000000000,
    attempts: [],
    questions: [
      {
        id: 'wsq-1',
        subjectId: 'sub-math',
        type: 'mcq',
        prompt: 'What is the discriminant of 2x² - 4x + 2 = 0?',
        options: ['16', '8', '0', '-8'],
        correctIndex: 2,
        marks: 2,
      },
      {
        id: 'wsq-2',
        subjectId: 'sub-math',
        type: 'short',
        prompt: 'Find the product of the roots of 3x² - 7x + 12 = 0 (enter a single number).',
        answerKey: '4',
        marks: 2,
      },
      {
        id: 'wsq-3',
        subjectId: 'sub-math',
        type: 'long',
        prompt: 'Derive the condition for two real and equal roots using the quadratic formula and verify with an example.',
        answerKey: 'D = b² - 4ac = 0 causes ±√D to vanish, giving repeated root x = -b / (2a).',
        marks: 4,
      },
    ],
  },
  {
    id: 'ws-sample-phy-1',
    title: 'Sample Worksheet: Kinematics & Velocity-Time Graphs',
    subjectId: 'sub-phy',
    topic: 'Kinematics',
    isSample: true,
    createdAt: 1700000001000,
    attempts: [],
    questions: [
      {
        id: 'wsq-p1',
        subjectId: 'sub-phy',
        type: 'mcq',
        prompt: 'The area under a velocity-time graph represents:',
        options: ['Acceleration', 'Displacement', 'Jerk', 'Momentum'],
        correctIndex: 1,
        marks: 2,
      },
      {
        id: 'wsq-p2',
        subjectId: 'sub-phy',
        type: 'short',
        prompt: 'What is the SI unit of acceleration? (write m/s^2)',
        answerKey: 'm/s^2',
        marks: 2,
      },
    ],
  },
];

export const SAMPLE_EXAMS: ExamRecord[] = [
  {
    id: 'exam-sample-friday-1',
    title: 'Sample Friday Combined Assessment (STEM)',
    date: '2026-12-18',
    durationMinutes: 30,
    totalMarks: 20,
    isFridayCombined: true,
    isSample: true,
    createdAt: 1700000000000,
    subjectAllocations: [
      { subjectId: 'sub-math', maxMarks: 8 },
      { subjectId: 'sub-phy', maxMarks: 6 },
      { subjectId: 'sub-chem', maxMarks: 6 },
    ],
    attempts: [],
    questions: [
      {
        id: 'exq-1',
        subjectId: 'sub-math',
        type: 'mcq',
        prompt: 'The value of sin(30°) + cos(60°) is:',
        options: ['0', '0.5', '1', '√3'],
        correctIndex: 2,
        marks: 4,
      },
      {
        id: 'exq-2',
        subjectId: 'sub-math',
        type: 'short',
        prompt: 'If a fair 6-sided die is rolled, what is the probability of rolling an even number? (fraction like 1/2)',
        answerKey: '1/2',
        marks: 4,
      },
      {
        id: 'exq-3',
        subjectId: 'sub-phy',
        type: 'mcq',
        prompt: 'Newton’s First Law of Motion is also known as the law of:',
        options: ['Momentum', 'Action-Reaction', 'Inertia', 'Gravitation'],
        correctIndex: 2,
        marks: 3,
      },
      {
        id: 'exq-4',
        subjectId: 'sub-phy',
        type: 'short',
        prompt: 'A 4 kg mass accelerates at 3 m/s². Enter the net force in Newtons (number only).',
        answerKey: '12',
        marks: 3,
      },
      {
        id: 'exq-5',
        subjectId: 'sub-chem',
        type: 'mcq',
        prompt: 'Which element has atomic number 6 and forms the backbone of organic chemistry?',
        options: ['Nitrogen', 'Carbon', 'Silicon', 'Boron'],
        correctIndex: 1,
        marks: 3,
      },
      {
        id: 'exq-6',
        subjectId: 'sub-chem',
        type: 'short',
        prompt: 'What is the chemical symbol for Sodium?',
        answerKey: 'Na',
        marks: 3,
      },
    ],
  },
];
