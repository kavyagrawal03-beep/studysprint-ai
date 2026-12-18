export interface EquationSolution {
  valid: boolean;
  error?: string;
  roots: string[];
  discriminant?: number;
  steps: string[];
}

export function solveLinearEquation(a: number, b: number): EquationSolution {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { valid: false, error: 'Enter valid numbers for a and b.', roots: [], steps: [] };
  }
  if (a === 0) {
    return {
      valid: true,
      roots: b === 0 ? ['Infinite solutions (0 = 0)'] : ['No solution (inconsistent equation)'],
      steps: [
        `Given equation: 0·x + (${b}) = 0`,
        b === 0 ? 'Identity holds for every real x.' : `${b} ≠ 0, so no x satisfies the equation.`,
      ],
    };
  }
  const x = -b / a;
  const formatted = Number.isInteger(x) ? String(x) : x.toFixed(6).replace(/\.?0+$/, '');
  return {
    valid: true,
    roots: [`x = ${formatted}`],
    steps: [
      `Start: ${a}x + (${b}) = 0`,
      `Subtract ${b} from both sides: ${a}x = ${-b}`,
      `Divide by ${a}: x = ${-b} / ${a} = ${formatted}`,
    ],
  };
}

export function solveQuadraticEquation(a: number, b: number, c: number): EquationSolution {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
    return { valid: false, error: 'Enter valid numeric coefficients.', roots: [], steps: [] };
  }
  if (a === 0) {
    const lin = solveLinearEquation(b, c);
    return {
      ...lin,
      steps: ['Since a = 0, equation reduces to linear bx + c = 0.', ...lin.steps],
    };
  }

  const D = b * b - 4 * a * c;
  const steps = [
    `Standard form: ${a}x² + (${b})x + (${c}) = 0`,
    `Discriminant D = b² - 4ac = (${b})² - 4(${a})(${c}) = ${D}`,
  ];

  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(6).replace(/\.?0+$/, ''));

  if (D > 0) {
    const sqrtD = Math.sqrt(D);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    steps.push(`Since D > 0, there are two distinct real roots: √D ≈ ${fmt(sqrtD)}`);
    steps.push(`x₁ = (-b + √D) / (2a) = (${-b} + ${fmt(sqrtD)}) / ${2 * a} = ${fmt(x1)}`);
    steps.push(`x₂ = (-b - √D) / (2a) = (${-b} - ${fmt(sqrtD)}) / ${2 * a} = ${fmt(x2)}`);
    return { valid: true, discriminant: D, roots: [`x₁ = ${fmt(x1)}`, `x₂ = ${fmt(x2)}`], steps };
  }

  if (D === 0) {
    const x = -b / (2 * a);
    steps.push('Since D = 0, there are two equal real roots.');
    steps.push(`x = -b / (2a) = ${-b} / ${2 * a} = ${fmt(x)}`);
    return { valid: true, discriminant: D, roots: [`x = ${fmt(x)} (repeated)`], steps };
  }

  const realPart = -b / (2 * a);
  const imagPart = Math.abs(Math.sqrt(-D) / (2 * a));
  steps.push('Since D < 0, roots are complex conjugates.');
  steps.push(`Real part = ${fmt(realPart)}, Imaginary part = ±${fmt(imagPart)}i`);
  return {
    valid: true,
    discriminant: D,
    roots: [`${fmt(realPart)} + ${fmt(imagPart)}i`, `${fmt(realPart)} - ${fmt(imagPart)}i`],
    steps,
  };
}

export type UnitCategory = 'length' | 'mass' | 'temperature' | 'time' | 'energy' | 'speed' | 'data';

export interface UnitDefinition {
  id: string;
  label: string;
  factorToBase: number; // ignored for temperature
}

export const UNIT_CATEGORIES: Record<UnitCategory, { label: string; units: UnitDefinition[] }> = {
  length: {
    label: 'Length',
    units: [
      { id: 'mm', label: 'Millimetres (mm)', factorToBase: 0.001 },
      { id: 'cm', label: 'Centimetres (cm)', factorToBase: 0.01 },
      { id: 'm', label: 'Metres (m)', factorToBase: 1 },
      { id: 'km', label: 'Kilometres (km)', factorToBase: 1000 },
      { id: 'in', label: 'Inches (in)', factorToBase: 0.0254 },
      { id: 'ft', label: 'Feet (ft)', factorToBase: 0.3048 },
      { id: 'mi', label: 'Miles (mi)', factorToBase: 1609.344 },
    ],
  },
  mass: {
    label: 'Mass',
    units: [
      { id: 'mg', label: 'Milligrams (mg)', factorToBase: 0.001 },
      { id: 'g', label: 'Grams (g)', factorToBase: 1 },
      { id: 'kg', label: 'Kilograms (kg)', factorToBase: 1000 },
      { id: 'lb', label: 'Pounds (lb)', factorToBase: 453.59237 },
      { id: 'oz', label: 'Ounces (oz)', factorToBase: 28.349523125 },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      { id: 'C', label: 'Celsius (°C)', factorToBase: 1 },
      { id: 'F', label: 'Fahrenheit (°F)', factorToBase: 1 },
      { id: 'K', label: 'Kelvin (K)', factorToBase: 1 },
    ],
  },
  time: {
    label: 'Time',
    units: [
      { id: 's', label: 'Seconds (s)', factorToBase: 1 },
      { id: 'min', label: 'Minutes (min)', factorToBase: 60 },
      { id: 'hr', label: 'Hours (hr)', factorToBase: 3600 },
      { id: 'day', label: 'Days', factorToBase: 86400 },
    ],
  },
  energy: {
    label: 'Energy',
    units: [
      { id: 'J', label: 'Joules (J)', factorToBase: 1 },
      { id: 'kJ', label: 'Kilojoules (kJ)', factorToBase: 1000 },
      { id: 'cal', label: 'Calories (cal)', factorToBase: 4.184 },
      { id: 'kcal', label: 'Kilocalories (kcal)', factorToBase: 4184 },
      { id: 'kWh', label: 'Kilowatt-hours (kWh)', factorToBase: 3600000 },
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      { id: 'm/s', label: 'm/s', factorToBase: 1 },
      { id: 'km/h', label: 'km/h', factorToBase: 1 / 3.6 },
      { id: 'mph', label: 'mph', factorToBase: 0.44704 },
    ],
  },
  data: {
    label: 'Digital Storage',
    units: [
      { id: 'B', label: 'Bytes (B)', factorToBase: 1 },
      { id: 'KB', label: 'Kilobytes (KB)', factorToBase: 1024 },
      { id: 'MB', label: 'Megabytes (MB)', factorToBase: 1024 * 1024 },
      { id: 'GB', label: 'Gigabytes (GB)', factorToBase: 1024 * 1024 * 1024 },
    ],
  },
};

export function convertUnitValue(
  category: UnitCategory,
  value: number,
  fromId: string,
  toId: string
): number {
  if (!Number.isFinite(value)) return 0;
  if (fromId === toId) return value;

  if (category === 'temperature') {
    let celsius = value;
    if (fromId === 'F') celsius = ((value - 32) * 5) / 9;
    else if (fromId === 'K') celsius = value - 273.15;

    if (toId === 'C') return celsius;
    if (toId === 'F') return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }

  const list = UNIT_CATEGORIES[category].units;
  const fromDef = list.find((u) => u.id === fromId);
  const toDef = list.find((u) => u.id === toId);
  if (!fromDef || !toDef) return 0;
  const baseVal = value * fromDef.factorToBase;
  return baseVal / toDef.factorToBase;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}
