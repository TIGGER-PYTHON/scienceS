/**
 * Complete 118-element dataset, Aufbau electron configuration solver
 * (with Cr/Cu and heavier d/f-block exceptions), and isotope stability
 * data for AtomBuilder and PeriodicTable simulations.
 */

export const ELEMENT_CATEGORIES = {
  alkali: { labelTh: 'โลหะแอลคาไล', labelEn: 'Alkali metal', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.18)', border: 'rgba(244, 63, 94, 0.45)' },
  alkaline: { labelTh: 'โลหะแอลคาไลน์เอิร์ท', labelEn: 'Alkaline earth metal', color: '#fb923c', bg: 'rgba(251, 146, 60, 0.18)', border: 'rgba(251, 146, 60, 0.45)' },
  transition: { labelTh: 'โลหะแทรนซิชัน', labelEn: 'Transition metal', color: '#facc15', bg: 'rgba(250, 204, 21, 0.15)', border: 'rgba(250, 204, 21, 0.40)' },
  'post-transition': { labelTh: 'โลหะหลังแทรนซิชัน', labelEn: 'Post-transition metal', color: '#4ade80', bg: 'rgba(74, 222, 128, 0.16)', border: 'rgba(74, 222, 128, 0.42)' },
  metalloid: { labelTh: 'กึ่งโลหะ', labelEn: 'Metalloid', color: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.18)', border: 'rgba(45, 212, 191, 0.45)' },
  nonmetal: { labelTh: 'อโลหะ', labelEn: 'Nonmetal', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.18)', border: 'rgba(56, 189, 248, 0.45)' },
  halogen: { labelTh: 'แฮโลเจน', labelEn: 'Halogen', color: '#818cf8', bg: 'rgba(129, 140, 248, 0.18)', border: 'rgba(129, 140, 248, 0.45)' },
  noble: { labelTh: 'แก๊สมีสกุล', labelEn: 'Noble gas', color: '#c084fc', bg: 'rgba(192, 132, 252, 0.18)', border: 'rgba(192, 132, 252, 0.45)' },
  lanthanide: { labelTh: 'แลนทาไนด์', labelEn: 'Lanthanide', color: '#f472b6', bg: 'rgba(244, 114, 182, 0.16)', border: 'rgba(244, 114, 182, 0.42)' },
  actinide: { labelTh: 'แอกทิไนด์', labelEn: 'Actinide', color: '#e879f9', bg: 'rgba(232, 121, 249, 0.16)', border: 'rgba(232, 121, 249, 0.42)' },
};

/**
 * Compact element tuples:
 * [z, symbol, nameTh, nameEn, mass, group, period, category, radius(pm), ie1(kJ/mol), en(Pauling), mp(°C)]
 * Real reference values (Clementi atomic radius, NIST IE1, Pauling EN, CRC melting point)
 * for Z=1–36 plus key heavier elements; null indicates "ไม่มีข้อมูล".
 */
const RAW_ELEMENTS = [
  // Period 1
  [1, 'H', 'ไฮโดรเจน', 'Hydrogen', 1.008, 1, 1, 'nonmetal', 53, 1312, 2.20, -259.2],
  [2, 'He', 'ฮีเลียม', 'Helium', 4.003, 18, 1, 'noble', 31, 2372, null, -272.2],
  // Period 2
  [3, 'Li', 'ลิเทียม', 'Lithium', 6.941, 1, 2, 'alkali', 167, 520, 0.98, 180.5],
  [4, 'Be', 'เบริลเลียม', 'Beryllium', 9.012, 2, 2, 'alkaline', 112, 900, 1.57, 1287],
  [5, 'B', 'โบรอน', 'Boron', 10.81, 13, 2, 'metalloid', 87, 801, 2.04, 2076],
  [6, 'C', 'คาร์บอน', 'Carbon', 12.011, 14, 2, 'nonmetal', 67, 1086, 2.55, 3550],
  [7, 'N', 'ไนโตรเจน', 'Nitrogen', 14.007, 15, 2, 'nonmetal', 56, 1402, 3.04, -210.0],
  [8, 'O', 'ออกซิเจน', 'Oxygen', 15.999, 16, 2, 'nonmetal', 48, 1314, 3.44, -218.8],
  [9, 'F', 'ฟลูออรีน', 'Fluorine', 18.998, 17, 2, 'halogen', 42, 1681, 3.98, -219.7],
  [10, 'Ne', 'นีออน', 'Neon', 20.180, 18, 2, 'noble', 38, 2081, null, -248.6],
  // Period 3
  [11, 'Na', 'โซเดียม', 'Sodium', 22.990, 1, 3, 'alkali', 190, 496, 0.93, 97.8],
  [12, 'Mg', 'แมกนีเซียม', 'Magnesium', 24.305, 2, 3, 'alkaline', 145, 738, 1.31, 650],
  [13, 'Al', 'อะลูมิเนียม', 'Aluminum', 26.982, 13, 3, 'post-transition', 118, 578, 1.61, 660.3],
  [14, 'Si', 'ซิลิคอน', 'Silicon', 28.085, 14, 3, 'metalloid', 111, 787, 1.90, 1414],
  [15, 'P', 'ฟอสฟอรัส', 'Phosphorus', 30.974, 15, 3, 'nonmetal', 98, 1012, 2.19, 44.2],
  [16, 'S', 'กำมะถัน', 'Sulfur', 32.06, 16, 3, 'nonmetal', 88, 1000, 2.58, 115.2],
  [17, 'Cl', 'คลอรีน', 'Chlorine', 35.45, 17, 3, 'halogen', 79, 1251, 3.16, -101.5],
  [18, 'Ar', 'อาร์กอน', 'Argon', 39.948, 18, 3, 'noble', 71, 1521, null, -189.4],
  // Period 4
  [19, 'K', 'โพแทสเซียม', 'Potassium', 39.098, 1, 4, 'alkali', 243, 419, 0.82, 63.5],
  [20, 'Ca', 'แคลเซียม', 'Calcium', 40.078, 2, 4, 'alkaline', 194, 590, 1.00, 842],
  [21, 'Sc', 'สแกนเดียม', 'Scandium', 44.956, 3, 4, 'transition', 184, 633, 1.36, 1541],
  [22, 'Ti', 'ไทเทเนียม', 'Titanium', 47.867, 4, 4, 'transition', 176, 659, 1.54, 1668],
  [23, 'V', 'วาเนเดียม', 'Vanadium', 50.942, 5, 4, 'transition', 171, 651, 1.63, 1910],
  [24, 'Cr', 'โครเมียม', 'Chromium', 51.996, 6, 4, 'transition', 166, 653, 1.66, 1907],
  [25, 'Mn', 'แมงกานีส', 'Manganese', 54.938, 7, 4, 'transition', 161, 717, 1.55, 1246],
  [26, 'Fe', 'เหล็ก', 'Iron', 55.845, 8, 4, 'transition', 156, 762, 1.83, 1538],
  [27, 'Co', 'โคบอลต์', 'Cobalt', 58.933, 9, 4, 'transition', 152, 760, 1.88, 1495],
  [28, 'Ni', 'นิกเกิล', 'Nickel', 58.693, 10, 4, 'transition', 149, 737, 1.91, 1455],
  [29, 'Cu', 'ทองแดง', 'Copper', 63.546, 11, 4, 'transition', 145, 745, 1.90, 1084.6],
  [30, 'Zn', 'สังกะสี', 'Zinc', 65.38, 12, 4, 'transition', 142, 906, 1.65, 419.5],
  [31, 'Ga', 'แกลเลียม', 'Gallium', 69.723, 13, 4, 'post-transition', 136, 579, 1.81, 29.8],
  [32, 'Ge', 'เจอร์เมเนียม', 'Germanium', 72.630, 14, 4, 'metalloid', 125, 762, 2.01, 938.3],
  [33, 'As', 'สารหนู', 'Arsenic', 74.922, 15, 4, 'metalloid', 114, 947, 2.18, 817],
  [34, 'Se', 'ซีลีเนียม', 'Selenium', 78.971, 16, 4, 'nonmetal', 103, 941, 2.55, 221],
  [35, 'Br', 'โบรมีน', 'Bromine', 79.904, 17, 4, 'halogen', 94, 1140, 2.96, -7.2],
  [36, 'Kr', 'คริปทอน', 'Krypton', 83.798, 18, 4, 'noble', 88, 1351, 3.00, -157.4],
  // Period 5
  [37, 'Rb', 'รูบิเดียม', 'Rubidium', 85.468, 1, 5, 'alkali', 265, 403, 0.82, 39.3],
  [38, 'Sr', 'สตรอนเทียม', 'Strontium', 87.62, 2, 5, 'alkaline', 219, 549, 0.95, 777],
  [39, 'Y', 'อิตเทรียม', 'Yttrium', 88.906, 3, 5, 'transition', 212, 600, 1.22, 1526],
  [40, 'Zr', 'เซอร์โคเนียม', 'Zirconium', 91.224, 4, 5, 'transition', 206, 640, 1.33, 1855],
  [41, 'Nb', 'ไนโอเบียม', 'Niobium', 92.906, 5, 5, 'transition', 198, 652, 1.60, 2477],
  [42, 'Mo', 'โมลิบดีนัม', 'Molybdenum', 95.95, 6, 5, 'transition', 190, 684, 2.16, 2623],
  [43, 'Tc', 'เทคนีเชียม', 'Technetium', 98, 7, 5, 'transition', 183, 702, 1.90, 2157],
  [44, 'Ru', 'รูทีเนียม', 'Ruthenium', 101.07, 8, 5, 'transition', 178, 710, 2.20, 2334],
  [45, 'Rh', 'โรเดียม', 'Rhodium', 102.91, 9, 5, 'transition', 173, 720, 2.28, 1964],
  [46, 'Pd', 'แพลเลเดียม', 'Palladium', 106.42, 10, 5, 'transition', 169, 804, 2.20, 1554.9],
  [47, 'Ag', 'เงิน', 'Silver', 107.87, 11, 5, 'transition', 165, 731, 1.93, 961.8],
  [48, 'Cd', 'แคดเมียม', 'Cadmium', 112.41, 12, 5, 'transition', 161, 868, 1.69, 321.1],
  [49, 'In', 'อินเดียม', 'Indium', 114.82, 13, 5, 'post-transition', 156, 558, 1.78, 156.6],
  [50, 'Sn', 'ดีบุก', 'Tin', 118.71, 14, 5, 'post-transition', 145, 709, 1.96, 231.9],
  [51, 'Sb', 'พลวง', 'Antimony', 121.76, 15, 5, 'metalloid', 133, 834, 2.05, 630.6],
  [52, 'Te', 'เทลลูเรียม', 'Tellurium', 127.60, 16, 5, 'metalloid', 123, 869, 2.10, 449.5],
  [53, 'I', 'ไอโอดีน', 'Iodine', 126.90, 17, 5, 'halogen', 115, 1008, 2.66, 113.7],
  [54, 'Xe', 'ซีนอน', 'Xenon', 131.29, 18, 5, 'noble', 108, 1170, 2.60, -111.8],
  // Period 6
  [55, 'Cs', 'ซีเซียม', 'Cesium', 132.91, 1, 6, 'alkali', 298, 376, 0.79, 28.5],
  [56, 'Ba', 'แบเรียม', 'Barium', 137.33, 2, 6, 'alkaline', 253, 503, 0.89, 727],
  // Lanthanides (57–71)
  [57, 'La', 'แลนทานัม', 'Lanthanum', 138.91, null, 6, 'lanthanide', 195, 538, 1.10, 920],
  [58, 'Ce', 'ซีเรียม', 'Cerium', 140.12, null, 6, 'lanthanide', 185, 534, 1.12, 795],
  [59, 'Pr', 'เพรซีโอดิเมียม', 'Praseodymium', 140.91, null, 6, 'lanthanide', null, 527, 1.13, 935],
  [60, 'Nd', 'นีโอดิเมียม', 'Neodymium', 144.24, null, 6, 'lanthanide', 206, 533, 1.14, 1024],
  [61, 'Pm', 'โพรมีเทียม', 'Promethium', 145, null, 6, 'lanthanide', null, 540, 1.13, 1042],
  [62, 'Sm', 'ซาแมเรียม', 'Samarium', 150.36, null, 6, 'lanthanide', null, 545, 1.17, 1072],
  [63, 'Eu', 'ยูโรเพียม', 'Europium', 151.96, null, 6, 'lanthanide', null, 547, 1.20, 826],
  [64, 'Gd', 'แกโดลิเนียม', 'Gadolinium', 157.25, null, 6, 'lanthanide', 233, 593, 1.20, 1312],
  [65, 'Tb', 'เทอร์เบียม', 'Terbium', 158.93, null, 6, 'lanthanide', null, 566, 1.20, 1356],
  [66, 'Dy', 'ดิสโพรเซียม', 'Dysprosium', 162.50, null, 6, 'lanthanide', null, 573, 1.22, 1407],
  [67, 'Ho', 'โฮลเมียม', 'Holmium', 164.93, null, 6, 'lanthanide', null, 581, 1.23, 1461],
  [68, 'Er', 'เออร์เบียม', 'Erbium', 167.26, null, 6, 'lanthanide', null, 589, 1.24, 1529],
  [69, 'Tm', 'ทูเลียม', 'Thulium', 168.93, null, 6, 'lanthanide', null, 597, 1.25, 1545],
  [70, 'Yb', 'อิตเทอร์เบียม', 'Ytterbium', 173.05, null, 6, 'lanthanide', null, 603, 1.10, 824],
  [71, 'Lu', 'ลูทีเชียม', 'Lutetium', 174.97, null, 6, 'lanthanide', null, 524, 1.27, 1652],
  // Period 6 continued
  [72, 'Hf', 'แฮฟเนียม', 'Hafnium', 178.49, 4, 6, 'transition', 208, 659, 1.30, 2233],
  [73, 'Ta', 'แทนทาลัม', 'Tantalum', 180.95, 5, 6, 'transition', 200, 761, 1.50, 3017],
  [74, 'W', 'ทังสเตน', 'Tungsten', 183.84, 6, 6, 'transition', 193, 770, 2.36, 3422],
  [75, 'Re', 'รีเนียม', 'Rhenium', 186.21, 7, 6, 'transition', 188, 760, 1.90, 3186],
  [76, 'Os', 'ออสเมียม', 'Osmium', 190.23, 8, 6, 'transition', 185, 840, 2.20, 3033],
  [77, 'Ir', 'อิริเดียม', 'Iridium', 192.22, 9, 6, 'transition', 180, 880, 2.20, 2446],
  [78, 'Pt', 'แพลทินัม', 'Platinum', 195.08, 10, 6, 'transition', 177, 870, 2.28, 1768.3],
  [79, 'Au', 'ทองคำ', 'Gold', 196.97, 11, 6, 'transition', 174, 890, 2.54, 1064.2],
  [80, 'Hg', 'ปรอท', 'Mercury', 200.59, 12, 6, 'transition', 171, 1007, 2.00, -38.8],
  [81, 'Tl', 'แทลเลียม', 'Thallium', 204.38, 13, 6, 'post-transition', 156, 589, 1.62, 304],
  [82, 'Pb', 'ตะกั่ว', 'Lead', 207.2, 14, 6, 'post-transition', 154, 716, 2.33, 327.5],
  [83, 'Bi', 'บิสมัท', 'Bismuth', 208.98, 15, 6, 'post-transition', 143, 703, 2.02, 271.4],
  [84, 'Po', 'พอโลเนียม', 'Polonium', 209, 16, 6, 'post-transition', 135, 812, 2.00, 254],
  [85, 'At', 'แอสทาทีน', 'Astatine', 210, 17, 6, 'halogen', 127, 899, 2.20, 302],
  [86, 'Rn', 'เรดอน', 'Radon', 222, 18, 6, 'noble', 120, 1037, null, -71],
  // Period 7
  [87, 'Fr', 'แฟรนเซียม', 'Francium', 223, 1, 7, 'alkali', null, 380, 0.70, 27],
  [88, 'Ra', 'เรเดียม', 'Radium', 226, 2, 7, 'alkaline', null, 509, 0.90, 700],
  // Actinides (89–103)
  [89, 'Ac', 'แอกทิเนียม', 'Actinium', 227, null, 7, 'actinide', null, 499, 1.10, 1050],
  [90, 'Th', 'ทอเรียม', 'Thorium', 232.04, null, 7, 'actinide', null, 587, 1.30, 1750],
  [91, 'Pa', 'โพรแทกทิเนียม', 'Protactinium', 231.04, null, 7, 'actinide', null, 568, 1.50, 1568],
  [92, 'U', 'ยูเรเนียม', 'Uranium', 238.03, null, 7, 'actinide', 175, 598, 1.38, 1132.2],
  [93, 'Np', 'เนปทูเนียม', 'Neptunium', 237, null, 7, 'actinide', null, 605, 1.36, 644],
  [94, 'Pu', 'พลูโทเนียม', 'Plutonium', 244, null, 7, 'actinide', null, 585, 1.28, 639.4],
  [95, 'Am', 'อะเมริเซียม', 'Americium', 243, null, 7, 'actinide', null, 578, 1.30, 1176],
  [96, 'Cm', 'คูเรียม', 'Curium', 247, null, 7, 'actinide', null, 581, 1.30, 1340],
  [97, 'Bk', 'เบอร์คีเลียม', 'Berkelium', 247, null, 7, 'actinide', null, 601, 1.30, 986],
  [98, 'Cf', 'แคลิฟอร์เนียม', 'Californium', 251, null, 7, 'actinide', null, 608, 1.30, 900],
  [99, 'Es', 'ไอน์สไตเนียม', 'Einsteinium', 252, null, 7, 'actinide', null, 619, 1.30, 860],
  [100, 'Fm', 'เฟอร์เมียม', 'Fermium', 257, null, 7, 'actinide', null, 627, 1.30, 1527],
  [101, 'Md', 'เมนเดลีเวียม', 'Mendelevium', 258, null, 7, 'actinide', null, 635, 1.30, 827],
  [102, 'No', 'โนเบเลียม', 'Nobelium', 259, null, 7, 'actinide', null, 642, 1.30, 827],
  [103, 'Lr', 'ลอว์เรนเซียม', 'Lawrencium', 266, null, 7, 'actinide', null, 470, 1.30, 1627],
  // Period 7 transactinides (104–118)
  [104, 'Rf', 'รัทเทอร์ฟอร์เดียม', 'Rutherfordium', 267, 4, 7, 'transition', null, null, null, null],
  [105, 'Db', 'ดุบเนียม', 'Dubnium', 268, 5, 7, 'transition', null, null, null, null],
  [106, 'Sg', 'ซีบอร์เกียม', 'Seaborgium', 269, 6, 7, 'transition', null, null, null, null],
  [107, 'Bh', 'โบห์เรียม', 'Bohrium', 270, 7, 7, 'transition', null, null, null, null],
  [108, 'Hs', 'ฮัสเซียม', 'Hassium', 277, 8, 7, 'transition', null, null, null, null],
  [109, 'Mt', 'ไมต์เนเรียม', 'Meitnerium', 278, 9, 7, 'transition', null, null, null, null],
  [110, 'Ds', 'ดาร์มสตัดเทียม', 'Darmstadtium', 281, 10, 7, 'transition', null, null, null, null],
  [111, 'Rg', 'เรินต์เกเนียม', 'Roentgenium', 282, 11, 7, 'transition', null, null, null, null],
  [112, 'Cn', 'โคเปอร์นิเซียม', 'Copernicium', 285, 12, 7, 'transition', null, null, null, null],
  [113, 'Nh', 'นิโฮเนียม', 'Nihonium', 286, 13, 7, 'post-transition', null, null, null, null],
  [114, 'Fl', 'ฟลีโรเวียม', 'Flerovium', 289, 14, 7, 'post-transition', null, null, null, null],
  [115, 'Mc', 'มอสโกเวียม', 'Moscovium', 290, 15, 7, 'post-transition', null, null, null, null],
  [116, 'Lv', 'ลิเวอร์มอเรียม', 'Livermorium', 293, 16, 7, 'post-transition', null, null, null, null],
  [117, 'Ts', 'เทนเนสซีน', 'Tennessine', 294, 17, 7, 'halogen', null, null, null, null],
  [118, 'Og', 'โอกาเนสซอน', 'Oganesson', 294, 18, 7, 'noble', null, null, null, null],
];

export const ELEMENTS = RAW_ELEMENTS.map(
  ([z, symbol, nameTh, nameEn, mass, group, period, category, radius, ie1, en, mp]) => ({
    z,
    symbol,
    nameTh,
    nameEn,
    mass,
    group,
    period,
    category,
    radius,
    ie1,
    en,
    mp,
  })
);

export const ELEMENT_BY_Z = Object.fromEntries(ELEMENTS.map((el) => [el.z, el]));

// Aufbau filling order: [n, subshellLetter, l, maxElectrons]
const AUFBAU_ORDER = [
  [1, 's', 0, 2],
  [2, 's', 0, 2],
  [2, 'p', 1, 6],
  [3, 's', 0, 2],
  [3, 'p', 1, 6],
  [4, 's', 0, 2],
  [3, 'd', 2, 10],
  [4, 'p', 1, 6],
  [5, 's', 0, 2],
  [4, 'd', 2, 10],
  [5, 'p', 1, 6],
  [6, 's', 0, 2],
  [4, 'f', 3, 14],
  [5, 'd', 2, 10],
  [6, 'p', 1, 6],
  [7, 's', 0, 2],
  [5, 'f', 3, 14],
  [6, 'd', 2, 10],
  [7, 'p', 1, 6],
];

// Ground-state neutral-atom Aufbau exceptions (adjustments as { 'subshell': delta })
const AUFBAU_EXCEPTIONS = {
  24: { '4s': -1, '3d': 1 }, // Cr: [Ar] 3d5 4s1
  29: { '4s': -1, '3d': 1 }, // Cu: [Ar] 3d10 4s1
  41: { '5s': -1, '4d': 1 }, // Nb
  42: { '5s': -1, '4d': 1 }, // Mo
  44: { '5s': -1, '4d': 1 }, // Ru
  45: { '5s': -1, '4d': 1 }, // Rh
  46: { '5s': -2, '4d': 2 }, // Pd
  47: { '5s': -1, '4d': 1 }, // Ag
  57: { '4f': -1, '5d': 1 }, // La
  58: { '4f': -1, '5d': 1 }, // Ce
  64: { '4f': -1, '5d': 1 }, // Gd
  78: { '6s': -1, '5d': 1 }, // Pt
  79: { '6s': -1, '5d': 1 }, // Au
  89: { '5f': -1, '6d': 1 }, // Ac
  90: { '5f': -2, '6d': 2 }, // Th
  91: { '5f': -1, '6d': 1 }, // Pa
  92: { '5f': -1, '6d': 1 }, // U
  93: { '5f': -1, '6d': 1 }, // Np
  96: { '5f': -1, '6d': 1 }, // Cm
};

const NOBLE_CORES = [
  { z: 86, symbol: 'Rn', subshells: 15 },
  { z: 54, symbol: 'Xe', subshells: 11 },
  { z: 36, symbol: 'Kr', subshells: 8 },
  { z: 18, symbol: 'Ar', subshells: 5 },
  { z: 10, symbol: 'Ne', subshells: 3 },
  { z: 2, symbol: 'He', subshells: 1 },
];

function fillNeutralSubshells(z) {
  const counts = {};
  let rem = Math.max(0, Math.min(118, z));
  for (const [n, letter, , cap] of AUFBAU_ORDER) {
    if (rem <= 0) break;
    const key = `${n}${letter}`;
    const take = Math.min(rem, cap);
    counts[key] = take;
    rem -= take;
  }
  const ex = AUFBAU_EXCEPTIONS[z];
  if (ex) {
    for (const [k, delta] of Object.entries(ex)) {
      counts[k] = (counts[k] || 0) + delta;
      if (counts[k] <= 0) delete counts[k];
    }
  }
  return counts;
}

/**
 * Compute electron configuration for an atom or ion with atomicNumber Z and
 * electronCount e. For cations (e < Z), removes electrons from highest n first
 * (e.g., 4s before 3d for transition metals). For anions (e > Z), adds by Aufbau.
 */
export function getElectronConfiguration(electronCount, atomicNumber = electronCount) {
  const e = Math.max(0, Math.min(118, Math.round(electronCount)));
  const z = Math.max(0, Math.min(118, Math.round(atomicNumber)));

  if (e === 0) {
    return {
      subshells: [],
      shells: [],
      fullTex: '\\text{ไม่มีอิเล็กตรอน}',
      shortTex: '\\text{ไม่มีอิเล็กตรอน}',
      valence: 0,
      isAufbauException: false,
      exceptionNote: null,
    };
  }

  let counts;
  if (z === 0 || e >= z) {
    // Neutral or anion: fill neutral Z (if neutral, apply exception), then add extra by Aufbau
    if (e === z) {
      counts = fillNeutralSubshells(z);
    } else {
      counts = fillNeutralSubshells(e);
      // Anions don't carry the neutral Cr/Cu exception of another element
      if (AUFBAU_EXCEPTIONS[e]) {
        counts = {};
        let rem = e;
        for (const [n, letter, , cap] of AUFBAU_ORDER) {
          if (rem <= 0) break;
          counts[`${n}${letter}`] = Math.min(rem, cap);
          rem -= Math.min(rem, cap);
        }
      }
    }
  } else {
    // Cation (e < z): start from neutral Z and remove (z - e) from highest n, then highest l
    counts = fillNeutralSubshells(z);
    let toRemove = z - e;
    const removalOrder = [...AUFBAU_ORDER].sort((a, b) => (b[0] - a[0]) || (b[2] - a[2]));
    for (const [n, letter] of removalOrder) {
      if (toRemove <= 0) break;
      const key = `${n}${letter}`;
      const have = counts[key] || 0;
      if (have > 0) {
        const drop = Math.min(have, toRemove);
        counts[key] = have - drop;
        if (counts[key] === 0) delete counts[key];
        toRemove -= drop;
      }
    }
  }

  // Order subshells by principal shell n then l (standard spectroscopic order: 1s 2s 2p 3s 3p 3d 4s...)
  const ordered = [...AUFBAU_ORDER]
    .sort((a, b) => (a[0] - b[0]) || (a[2] - b[2]))
    .map(([n, letter, l]) => ({ n, letter, l, key: `${n}${letter}`, count: counts[`${n}${letter}`] || 0 }))
    .filter((s) => s.count > 0);

  // Also build shell totals [K, L, M, N, ...]
  const maxN = ordered.reduce((m, s) => Math.max(m, s.n), 0);
  const shells = Array.from({ length: maxN }, () => 0);
  for (const s of ordered) {
    shells[s.n - 1] += s.count;
  }

  const fullTex = ordered.map((s) => `${s.n}${s.letter}^{${s.count}}`).join('\\,');

  // Noble gas shorthand
  let shortTex = fullTex;
  for (const core of NOBLE_CORES) {
    if (e > core.z) {
      const coreCounts = fillNeutralSubshells(core.z);
      const matchesCore = Object.entries(coreCounts).every(([k, v]) => (counts[k] || 0) >= v);
      if (matchesCore) {
        const rest = ordered.filter((s) => !coreCounts[s.key]);
        shortTex = `[\\mathrm{${core.symbol}}]\\,${rest.map((s) => `${s.n}${s.letter}^{${s.count}}`).join('\\,')}`;
        break;
      }
    }
  }

  // Valence electrons = electrons in outermost principal shell n
  const valence = shells[shells.length - 1] || 0;

  const isAufbauException = e === z && Boolean(AUFBAU_EXCEPTIONS[z]);
  let exceptionNote = null;
  if (e === 24 && z === 24) {
    exceptionNote = 'ข้อยกเว้นหลักอาฟบาว (Cr): จัดเรียงเป็น 3d⁵ 4s¹ แทน 3d⁴ 4s² เพราะออร์บิทัล 3d ที่บรรจุครึ่ง (half-filled) มีความเสถียรสูงกว่า';
  } else if (e === 29 && z === 29) {
    exceptionNote = 'ข้อยกเว้นหลักอาฟบาว (Cu): จัดเรียงเป็น 3d¹⁰ 4s¹ แทน 3d⁹ 4s² เพราะออร์บิทัล 3d ที่บรรจุเต็ม (fully-filled) มีความเสถียรสูงกว่า';
  }

  return {
    subshells: ordered,
    shells,
    fullTex,
    shortTex,
    valence,
    isAufbauException,
    exceptionNote,
  };
}

// Exact stable / observationally stable neutron numbers for Z = 1..36
export const STABLE_NEUTRONS = {
  1: [0, 1],
  2: [1, 2],
  3: [3, 4],
  4: [5],
  5: [5, 6],
  6: [6, 7],
  7: [7, 8],
  8: [8, 9, 10],
  9: [10],
  10: [10, 11, 12],
  11: [12],
  12: [12, 13, 14],
  13: [14],
  14: [14, 15, 16],
  15: [16],
  16: [16, 17, 18, 20],
  17: [18, 20],
  18: [18, 20, 22],
  19: [20, 22],
  20: [20, 22, 23, 24, 26, 28],
  21: [24],
  22: [24, 25, 26, 27, 28],
  23: [28],
  24: [26, 28, 29, 30],
  25: [30],
  26: [28, 30, 31, 32],
  27: [32],
  28: [30, 32, 33, 34, 36],
  29: [34, 36],
  30: [34, 36, 37, 38, 40],
  31: [38, 40],
  32: [38, 40, 41, 42, 44],
  33: [42],
  34: [40, 42, 43, 44, 46, 48],
  35: [44, 46],
  36: [42, 44, 46, 47, 48, 50],
};

// Most abundant / default neutron count for quick-set
export const DEFAULT_NEUTRONS = {
  0: 0, 1: 0, 2: 2, 3: 4, 4: 5, 5: 6, 6: 6, 7: 7, 8: 8, 9: 10, 10: 10,
  11: 12, 12: 12, 13: 14, 14: 14, 15: 16, 16: 16, 17: 18, 18: 22, 19: 20, 20: 20,
  21: 24, 22: 26, 23: 28, 24: 28, 25: 30, 26: 30, 27: 32, 28: 30, 29: 34, 30: 34,
  31: 38, 32: 42, 33: 42, 34: 46, 35: 44, 36: 48,
};

/**
 * Evaluate nuclear stability for Z = 0..36.
 */
export function getIsotopeStability(protons, neutrons) {
  if (protons === 0) {
    if (neutrons === 0) return { stable: false, status: 'empty', label: 'ยังไม่มีนิวเคลียส', hint: 'เพิ่มโปรตอนอย่างน้อย 1 ตัวเพื่อสร้างอะตอมของธาตุ' };
    return { stable: false, status: 'unstable', label: 'นิวตรอนอิสระ (ไม่เสถียร)', hint: 'นิวตรอนอิสระไม่มีโปรตอนจะสลายตัว (ครึ่งชีวิต ~10.2 นาที)' };
  }
  const stableList = STABLE_NEUTRONS[protons] || [];
  if (stableList.includes(neutrons)) {
    return {
      stable: true,
      status: 'stable',
      label: 'เสถียร (Stable)',
      hint: `สัดส่วน N/Z = ${(neutrons / protons).toFixed(2)} อยู่ในแถบความเสถียรของนิวเคลียส`,
    };
  }
  const minStable = Math.min(...stableList);
  const maxStable = Math.max(...stableList);
  if (neutrons < minStable) {
    return {
      stable: false,
      status: 'unstable',
      label: 'ไม่เสถียร (นิวตรอนน้อยเกินไป)',
      hint: `โปรตอนมากเมื่อเทียบกับนิวตรอน (N/Z = ${(neutrons / protons).toFixed(2)}) มักสลายตัวแบบ $\\beta^+$ หรือจับอิเล็กตรอน · ค่าเสถียรหลัก N = ${stableList.join(', ')}`,
    };
  }
  if (neutrons > maxStable) {
    return {
      stable: false,
      status: 'unstable',
      label: 'ไม่เสถียร (นิวตรอนมากเกินไป)',
      hint: `นิวตรอนมากเกินแถบเสถียร (N/Z = ${(neutrons / protons).toFixed(2)}) มักสลายตัวแบบ $\\beta^-$ · ค่าเสถียรหลัก N = ${stableList.join(', ')}`,
    };
  }
  return {
    stable: false,
    status: 'unstable',
    label: 'ไม่เสถียร (ไอโซโทปกัมมันตรังสี)',
    hint: `นิวเคลียสเลขคี่-คี่ หรือไม่สมดุล (N/Z = ${(neutrons / protons).toFixed(2)}) · ค่าเสถียรหลัก N = ${stableList.join(', ')}`,
  };
}

/**
 * Format nuclide notation in KaTeX: ^{A}_{Z}\mathrm{X}^{q}
 */
export function formatNuclideTex(protons, neutrons, electrons) {
  if (protons <= 0) return '\\text{—}';
  const el = ELEMENT_BY_Z[protons];
  const massNumber = protons + neutrons;
  const charge = protons - electrons;
  let chargeStr = '';
  if (charge === 1) chargeStr = '+';
  else if (charge === -1) chargeStr = '-';
  else if (charge > 1) chargeStr = `${charge}+`;
  else if (charge < -1) chargeStr = `${Math.abs(charge)}-`;
  return `^{${massNumber}}_{${protons}}\\mathrm{${el.symbol}}${chargeStr ? `^{${chargeStr}}` : ''}`;
}
