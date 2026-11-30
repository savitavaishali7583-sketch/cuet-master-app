import { SubjectSyllabus } from './types';

export const INITIAL_SYLLABUS: SubjectSyllabus[] = [
  {
    name: 'GK',
    color: '#F27D26',
    topics: [
      {
        id: 'gt-mental',
        title: 'Numerical Ability & Fundamentals',
        description: 'Building strong foundations in numbers and calculations.',
        isCompleted: false,
        subtopics: [
          'Basic Numbers: Natural, Whole, Integers', 
          'HCF & LCM Core Concepts',
          'Fast Calculation: Simplification & BODMAS', 
          'Percentage: From Fraction to Percent', 
          'Profit, Loss & Discount Basics',
          'Time, Speed & Distance: Basic Units'
        ]
      },
      {
        id: 'gt-reasoning',
        title: 'Mathematical Reasoning & Stats',
        description: 'Applying mathematical concepts to solve logic problems.',
        isCompleted: false,
        subtopics: [
          'Basic Arithmetic Mean & Averages', 
          'Algebraic Identities & Equations', 
          'Mensuration: 2D Areas & Perimeters', 
          'Volume & Surface Area of Solids',
          'Data Handling: Tables & Bar Graphs'
        ]
      },
      {
        id: 'gt-logical',
        title: 'Logical & Analytical Reasoning',
        description: 'Pattern recognition and logical deduction skills.',
        isCompleted: false,
        subtopics: [
          'Introduction to Series (Number & Letter)', 
          'Coding-Decoding Principles', 
          'Blood Relations: Family Tree Basics', 
          'Direction Sense & Spatial awareness',
          'Venn Diagrams & Syllogism',
          'Logical Puzzles & Seating Arrangements'
        ]
      },
      {
        id: 'gt-current',
        title: 'GK & Current Affairs 2026',
        description: 'Staying updated with national and global trends.',
        isCompleted: false,
        subtopics: [
          'National Events & Policy Shifts', 
          'International Summits & Global Bodies', 
          'Latest Science & Space Missions', 
          'Awards, Honors & Sports Highlights',
          'Banking & Economic Basics for GK'
        ]
      }
    ]
  },
  {
    name: 'English',
    color: '#00FF00',
    topics: [
      { 
        id: 'eng-grammar', 
        title: 'Foundational Grammar', 
        description: 'Mastering the core building blocks of English.', 
        isCompleted: false, 
        subtopics: [
          'Parts of Speech: From Noun to Conjunction', 
          'Tense mastery: Present, Past, Future',
          'Active & Passive Voice Rules',
          'Direct & Indirect Speech Basics',
          'Subject-Verb Agreement Principles'
        ] 
      },
      { 
        id: 'eng-verbal', 
        title: 'Vocabulary & Verbal Ability', 
        description: 'Expanding word power and usage accuracy.', 
        isCompleted: false, 
        subtopics: [
          'Synonyms & Antonyms: Contextual usage', 
          'Idioms & Phrases for Exam', 
          'One Word Substitution', 
          'Sentence Rearrangement (Para-jumbles)',
          'Choosing the Correct Spelling/Word'
        ] 
      },
      { 
        id: 'eng-rc', 
        title: 'Reading Comprehension Strategies', 
        description: 'Analyzing and extracting meaning from texts.', 
        isCompleted: false, 
        subtopics: [
          'Identifying Main Idea & Tone', 
          'Factual Passage Analysis', 
          'Narrative & Literary Analysis',
          'Inference-based Question Solving'
        ] 
      }
    ]
  },
  {
    name: 'Biology',
    color: '#FF4E00',
    topics: [
      { 
        id: 'bio-u6', 
        title: 'Reproduction Systems', 
        description: 'Detailed study of plant and human reproduction.', 
        isCompleted: false, 
        subtopics: [
          'Flower Basics to Sexual Reproduction', 
          'Human Male & Female Anatomy', 
          'Gametogenesis & Fertilization',
          'Embryonic Development',
          'Reproductive Health & Contraception'
        ] 
      },
      { 
        id: 'bio-u7', 
        title: 'Genetics & Molecular Biology', 
        description: 'The science of inheritance and evolution.', 
        isCompleted: false, 
        subtopics: [
          'Principles of Inheritance (Mendel)', 
          'DNA: Structure, Packaging & Replication', 
          'Transcription & Translation Processes', 
          'Human Genome Project & Fingerprinting',
          'Theories of Evolution & Mechanism'
        ] 
      },
      { 
        id: 'bio-u8', 
        title: 'Biology in Human Welfare', 
        description: 'Health, immunity, and microbial applications.', 
        isCompleted: false, 
        subtopics: [
          'Pathogens & Common Diseases', 
          'Innate & Acquired Immunity', 
          'Vaccination & Tissue Culture',
          'Microbes in Food & Industry',
          'Integrated Pest Management'
        ] 
      },
      { 
        id: 'bio-u9', 
        title: 'Biotechnology Tools & Apps', 
        description: 'Modern genetic engineering and its impact.', 
        isCompleted: false, 
        subtopics: [
          'Restriction Enzymes & Cloning Vectors', 
          'PCR & Downstream Processing', 
          'GM Crops & Insulin Production',
          'Gene Therapy & Molecular Diagnosis'
        ] 
      }
    ]
  },
  {
    name: 'Physics',
    color: '#FF00FF',
    topics: [
      { 
        id: 'phy-u1-2', 
        title: 'Electricity & Electrostatics', 
        description: 'Charges, fields, and circuit foundations.', 
        isCompleted: false, 
        subtopics: [
          'Coulomb\'s Law & Electric Fields', 
          'Gauss Theorem & Applications',
          'Capacitance & Dielectrics', 
          'Current basics: Ohm\'s Law & Resistance',
          'Kirchhoff\'s Rules & Wheatstone Bridge'
        ] 
      },
      { 
        id: 'phy-u3-4', 
        title: 'Magnetism & AC Circuits', 
        description: 'Magnetic forces and alternating currents.', 
        isCompleted: false, 
        subtopics: [
          'Magnetic Effect of Current (Biot-Savart)', 
          'Torque on Current Loop',
          'Faraday\'s Law of Induction', 
          'LCR Series Circuits & Resonance',
          'AC Generator & Transformers'
        ] 
      },
      { 
        id: 'phy-u5-6', 
        title: 'Electromagnetism & Optics', 
        description: 'Light, waves, and optical instruments.', 
        isCompleted: false, 
        subtopics: [
          'EM Waves & Spectrum Basics', 
          'Reflection & Refraction Basics',
          'Prisms & Optical Instruments', 
          'Wave Optics: Huygens Principle',
          'Interference & Polarisation'
        ] 
      },
      { 
        id: 'phy-u7-9', 
        title: 'Modern Physics & Devices', 
        description: 'Atoms, nuclei, and semiconductor electronics.', 
        isCompleted: false, 
        subtopics: [
          'Photoelectric Effect & Photons', 
          'Bohr\'s Model of Hydrogen Atom', 
          'Nuclear Binding Energy & Decay', 
          'p-n Junction Diode behavior',
          'Logic Gates: AND, OR, NOT, NAND, NOR'
        ] 
      }
    ]
  },
  {
    name: 'Chemistry',
    color: '#00FFFF',
    topics: [
      { 
        id: 'chem-physical', 
        title: 'Core Physical Chemistry', 
        description: 'Solutions, Electrochemistry, and Kinetics.', 
        isCompleted: false, 
        subtopics: [
          'Types of Solutions & Solubility', 
          'Colligative Properties mastery',
          'Galvanic Cells & Standard Potential', 
          'Electrolysis basics (Faraday\'s Laws)',
          'Order & Molecularity of Reactions'
        ] 
      },
      { 
        id: 'chem-inorganic', 
        title: 'Inorganic Structure & Bonds', 
        description: 'Element blocks and metal compounds.', 
        isCompleted: false, 
        subtopics: [
          'Properties of d and f block elements', 
          'Potassium Permanganate/Dichromate',
          'Coordination compounds: IUPAC names', 
          'Isomerism & Crystal Field Theory'
        ] 
      },
      { 
        id: 'chem-organic-1', 
        title: 'Organic Chemistry: Basics to Alcohols', 
        description: 'Fundamental organic reactions and mechanisms.', 
        isCompleted: false, 
        subtopics: [
          'Haloalkanes: SN1 & SN2 Mechanisms', 
          'Preparation of Alcohols & Phenols',
          'Acidity of Phenols vs Alcohols',
          'Ether Synthesis: Williamson\'s'
        ] 
      },
      { 
        id: 'chem-organic-2', 
        title: 'Advanced Organic & Biomolecules', 
        description: 'Carbonyl compounds and life chemistry.', 
        isCompleted: false, 
        subtopics: [
          'Aldehydes & Ketones: Nucleophilic attack', 
          'Carboxylic Acids & Amines basics',
          'Carbohydrates: Monosaccharides',
          'Proteins: Amino Acids & Peptide bond',
          'Vitamins & Nucleic Acids (DNA/RNA)'
        ] 
      }
    ]
  },
  {
    name: 'Maths',
    color: '#7C3AED',
    topics: [
      { 
        id: 'math-algebra', 
        title: 'Relations, Functions & Matrices', 
        description: 'Fundamental linear and set algebra.', 
        isCompleted: false, 
        subtopics: [
          'Types of Relations & Functions', 
          'Inverse Trig Function Formulas',
          'Matrix Operations & Transpose',
          'Determinants & Cramers Rule Basics',
          'Adjoint & Inverse of a Matrix'
        ] 
      },
      { 
        id: 'math-calculus', 
        title: 'Calculus: Differentiation & Integration', 
        description: 'Mastering rates of change and area.', 
        isCompleted: false, 
        subtopics: [
          'Chain Rule & Implicit Functions', 
          'Increasing & Decreasing Functions',
          'Indefinite Integrals: Basic Patterns',
          'Definite Integrals & Properties',
          'Differential Equations: Variable Separable'
        ] 
      },
      { 
        id: 'math-vectors-prob', 
        title: 'Vectors, 3D Geometry & Probability', 
        description: 'Advanced mathematics for spatial and chance analysis.', 
        isCompleted: false, 
        subtopics: [
          'Vector Addition & Scalar Product', 
          'Cross Product & Triple Product',
          'Direction Cosines & Direction Ratios',
          'Conditional Probability & Bayes Theorem',
          'Binomial Distribution Mastery'
        ] 
      }
    ]
  },
  {
    name: 'Indian History',
    icon: 'History',
    color: '#92400E',
    topics: [
      {
        id: 'hist-empires',
        title: 'Ancient & Medieval Empires',
        description: 'Chronology of major dynasties from Maurya to Mughals.',
        isCompleted: false,
        subtopics: [
          'The Mauryan Empire: Ashoka & Administration',
          'Gupta Dynasty: The Golden Age of India',
          'Chola Empire: Maritime & Cultural Impact',
          'Delhi Sultanate: Slave to Lodi Dynasties',
          'The Mughal Empire: Akbar to Aurangzeb',
          'Vijayanagara Empire: Southern Glory'
        ]
      },
      {
        id: 'hist-british',
        title: 'The British Rule & Raj',
        description: 'Colonial expansion, economy, and the Struggle for Independence.',
        isCompleted: false,
        subtopics: [
          'East India Company: Battle of Plassey onwards',
          '1857 Revolt: Causes & Consequences',
          'Socio-Religious Reform Movements',
          'The Indian National Congress Era',
          'Non-Cooperation and Quit India Movements',
          'Partition and the Independence Act 1947'
        ]
      },
      {
        id: 'hist-post',
        title: 'Post-Independence Leaders',
        description: 'Constitutional heads and Prime Ministers since 1947.',
        isCompleted: false,
        subtopics: [
          'First Cabinet: Nehru Era Principles',
          'Presidents of India: Draupadi Murmu to Rajendra Prasad',
          'Prime Ministers: Key Policy Shifts (LPG to Now)',
          'Integration of Princely States (Sardar Patel)',
          'Economic Five-Year Plans & Green Revolution',
          'Modern India: Space & Atomic Milestones'
        ]
      }
    ]
  }
];
