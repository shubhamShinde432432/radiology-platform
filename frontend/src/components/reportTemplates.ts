// RADVIEW TELEREPORTING — X-Ray normal report templates
// Maps the patient dropdown body_part value to { findings, impression }

export interface ReportTemplate {
  findings: string;
  impression: string;
}

const TEMPLATES: Record<string, ReportTemplate> = {
  "Chest PA": {
    findings:
      "• Both lung fields are clear. No focal consolidation, collapse or pleural effusion seen.\n" +
      "• No pneumothorax seen.\n" +
      "• Cardiac silhouette is normal in size and shape. CTR < 0.5.\n" +
      "• Both costophrenic angles are sharp.\n" +
      "• Bony thorax - ribs, clavicles and thoracic vertebrae appear normal.\n" +
      "• Both domes of diaphragm are normal in position and contour.\n" +
      "• No soft tissue abnormality seen.",
    impression: "Normal Chest X-Ray. No significant abnormality detected.",
  },

  "Chest AP": {
    findings:
      "• Both lung fields are clear. No focal consolidation, collapse or pleural effusion seen.\n" +
      "• No pneumothorax seen.\n" +
      "• Cardiac silhouette appears normal in size, mildly magnified due to AP technique.\n" +
      "• Both costophrenic angles are sharp.\n" +
      "• Bony thorax appears normal.\n" +
      "• Both domes of diaphragm are normal.",
    impression: "Normal Chest AP X-Ray. No significant abnormality detected.",
  },

  "Chest LAT": {
    findings:
      "• Retrosternal and retrocardiac spaces are clear.\n" +
      "• No pleural effusion / consolidation seen.\n" +
      "• Vertebral bodies are normal.\n" +
      "• Diaphragm and cardiac silhouette appear normal.",
    impression: "Normal Chest Lateral X-Ray.",
  },

  "Abdomen Standing/Erect": {
    findings:
      "• Bowel gas pattern is normal. No dilated bowel loops seen.\n" +
      "• No air-fluid levels seen.\n" +
      "• No free gas under diaphragm seen.\n" +
      "• No radio-opaque calculus seen in renal / ureteric / bladder region.\n" +
      "• Psoas shadows are well maintained.\n" +
      "• Bony skeleton appears normal.",
    impression: "Normal Abdominal X-Ray.",
  },

  "Abdomen Supine": {
    findings:
      "• Bowel gas pattern is normal. No dilated bowel loops seen.\n" +
      "• No free gas under diaphragm seen.\n" +
      "• No radio-opaque calculus seen in renal / ureteric / bladder region.\n" +
      "• Psoas shadows are well maintained.\n" +
      "• Bony skeleton appears normal.",
    impression: "Normal Abdominal X-Ray.",
  },

  "Skull AP/LAT": {
    findings:
      "• Calvarium is normal in thickness and density.\n" +
      "• No fracture line seen.\n" +
      "• Sutures are normal.\n" +
      "• Sella turcica is normal in size and shape.\n" +
      "• Paranasal sinuses are well aerated.\n" +
      "• No intracranial calcification seen.",
    impression: "Normal Skull X-Ray. No fracture seen.",
  },

  "Nasopharynx": {
    findings:
      "• Nasopharyngeal airway is patent and normal in width.\n" +
      "• No adenoid hypertrophy seen.\n" +
      "• Soft palate and posterior pharyngeal wall appear normal.\n" +
      "• No prevertebral soft tissue swelling seen.\n" +
      "• Cervical vertebrae appear normal.",
    impression: "Normal Nasopharynx X-Ray. No adenoid hypertrophy.",
  },

  "Neck AP/LAT": {
    findings:
      "• Airway is in midline and patent.\n" +
      "• No prevertebral / retropharyngeal soft tissue swelling seen.\n" +
      "• Epiglottis and aryepiglottic folds appear normal.\n" +
      "• No radio-opaque foreign body seen.\n" +
      "• Cervical vertebrae are normal in alignment.\n" +
      "• No abnormal calcification seen.",
    impression: "Normal Neck X-Ray.",
  },

  "Cervical Spine AP/LAT": {
    findings:
      "• Cervical lordosis is maintained.\n" +
      "• Vertebral bodies are normal in height and alignment.\n" +
      "• Intervertebral disc spaces are normal.\n" +
      "• No prevertebral soft tissue swelling seen.\n" +
      "• Facet joints and spinous processes appear normal.\n" +
      "• No fracture / dislocation seen.",
    impression: "Normal Cervical Spine X-Ray.",
  },

  "Thoracic Spine AP/LAT": {
    findings:
      "• Thoracic kyphosis is maintained.\n" +
      "• Vertebral bodies are normal in height and alignment.\n" +
      "• Disc spaces are normal.\n" +
      "• No paravertebral soft tissue shadow seen.\n" +
      "• Pedicles are intact.",
    impression: "Normal Dorsal Spine X-Ray.",
  },

  "Lumbar Spine AP/LAT": {
    findings:
      "• Lumbar lordosis is maintained.\n" +
      "• Vertebral bodies are normal in height and alignment.\n" +
      "• Disc spaces are normal. No disc space narrowing seen.\n" +
      "• No spondylolisthesis / spondylolysis seen.\n" +
      "• Pedicles and transverse processes are intact.\n" +
      "• Sacroiliac joints appear normal.",
    impression: "Normal Lumbar Spine X-Ray.",
  },

  "Coccyx AP/LAT": {
    findings:
      "• Coccyx is normal in alignment and curvature.\n" +
      "• No fracture / dislocation seen.\n" +
      "• Sacrum and sacrococcygeal joint appear normal.\n" +
      "• No soft tissue abnormality seen.",
    impression: "Normal Coccyx X-Ray.",
  },

  "Shoulder AP/LAT": {
    findings:
      "• Glenohumeral joint is normal. No dislocation seen.\n" +
      "• Acromioclavicular joint is normal.\n" +
      "• Head of humerus is normal in shape and density.\n" +
      "• No fracture seen.\n" +
      "• No soft tissue calcification seen.",
    impression: "Normal Shoulder X-Ray.",
  },

  "Elbow AP/LAT": {
    findings:
      "• Elbow joint is normal. No effusion seen.\n" +
      "• Distal humerus, proximal radius and ulna are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• Fat pads are normal.",
    impression: "Normal Elbow X-Ray.",
  },

  "Wrist AP/LAT": {
    findings:
      "• Carpal bones are normal in alignment.\n" +
      "• No scaphoid fracture seen.\n" +
      "• Distal radius and ulna are normal.\n" +
      "• Joint spaces are normal.\n" +
      "• No soft tissue swelling seen.",
    impression: "Normal Wrist X-Ray.",
  },

  "Hand AP/LAT": {
    findings:
      "• Metacarpals and phalanges are normal.\n" +
      "• Joint spaces are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• No periarticular erosion seen.\n" +
      "• Soft tissues appear normal.",
    impression: "Normal Hand X-Ray.",
  },

  "Hand AP/Oblique": {
    findings:
      "• Metacarpals and phalanges are normal.\n" +
      "• Joint spaces are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• No periarticular erosion seen.\n" +
      "• Soft tissues appear normal.",
    impression: "Normal Hand X-Ray.",
  },

  "Fingers AP/LAT": {
    findings:
      "• Phalanges of the finger are normal.\n" +
      "• Interphalangeal and metacarpophalangeal joints are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• No soft tissue swelling seen.\n" +
      "• No foreign body seen.",
    impression: "Normal Finger X-Ray.",
  },

  "Femur AP/LAT": {
    findings:
      "• Femur is normal in length, shape and density.\n" +
      "• No fracture seen.\n" +
      "• Hip and knee joints appear normal.\n" +
      "• No periosteal reaction / lytic lesion seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Femur X-Ray.",
  },

  "Knee AP/LAT": {
    findings:
      "• Knee joint is normal. Joint space is maintained.\n" +
      "• No fracture seen.\n" +
      "• No joint effusion seen.\n" +
      "• Patella is in normal position.\n" +
      "• No osteophytes / degenerative changes seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Knee X-Ray.",
  },

  "Tibia-Fibula AP/LAT": {
    findings:
      "• Tibia and fibula are normal in length and alignment.\n" +
      "• No fracture seen.\n" +
      "• Knee and ankle joints appear normal.\n" +
      "• No periosteal reaction seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Tibia-Fibula X-Ray.",
  },

  "Ankle AP/LAT": {
    findings:
      "• Ankle mortise is normal.\n" +
      "• Distal tibia, fibula and talus are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• No soft tissue swelling seen.",
    impression: "Normal Ankle X-Ray.",
  },

  "Foot AP/LAT": {
    findings:
      "• Tarsal, metatarsal and phalangeal bones are normal.\n" +
      "• Joint spaces are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• No calcaneal spur seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Foot X-Ray.",
  },

  "Foot AP/Oblique": {
    findings:
      "• Tarsal, metatarsal and phalangeal bones are normal.\n" +
      "• Joint spaces are normal.\n" +
      "• No fracture / dislocation seen.\n" +
      "• No calcaneal spur seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Foot X-Ray.",
  },

  "KUB": {
    findings:
      "• No radio-opaque calculus seen along KUB region.\n" +
      "• Bowel gas pattern is normal.\n" +
      "• Bony skeleton appears normal.",
    impression: "No evidence of radio-opaque calculus.",
  },

  "Mastoid": {
    findings:
      "• Both mastoid air cells are well pneumatized and clear.\n" +
      "• No sclerosis / erosion seen.\n" +
      "• Tegmen is intact.\n" +
      "• External auditory canal and ossicles appear normal.\n" +
      "• No soft tissue swelling seen.",
    impression: "Normal Mastoid X-Ray. No evidence of mastoiditis.",
  },

  "Clavicle AP": {
    findings:
      "• Clavicle is intact. No fracture seen.\n" +
      "• Acromioclavicular and sternoclavicular joints are normal.\n" +
      "• No dislocation seen.\n" +
      "• Adjacent ribs and soft tissues appear normal.",
    impression: "Normal Clavicle X-Ray. No fracture seen.",
  },

  "Humerus AP/LAT": {
    findings:
      "• Humerus is normal in length, shape and density.\n" +
      "• No fracture / dislocation seen.\n" +
      "• Shoulder and elbow joints appear normal.\n" +
      "• No periosteal reaction / lytic lesion seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Humerus X-Ray.",
  },

  "Forearm AP/LAT": {
    findings:
      "• Radius and ulna are normal in length and alignment.\n" +
      "• No fracture / dislocation seen.\n" +
      "• Elbow and wrist joints appear normal.\n" +
      "• Interosseous space is normal.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Forearm X-Ray.",
  },

  "Hip AP/LAT": {
    findings:
      "• Hip joint space is normal and maintained.\n" +
      "• Femoral head is normal in shape and density. No AVN / collapse seen.\n" +
      "• Acetabulum is normal.\n" +
      "• Neck of femur is intact. No fracture seen.\n" +
      "• Soft tissues are normal.",
    impression: "Normal Hip Joint X-Ray.",
  },

  "PBH": {
    findings:
      "• Both hip joints are normal. Joint spaces are maintained.\n" +
      "• Femoral heads are normal in shape and density. No AVN changes seen.\n" +
      "• Acetabulum is normal.\n" +
      "• Pelvic bones are intact. No fracture seen.\n" +
      "• Sacroiliac joints are normal.",
    impression: "Normal Pelvis with Both Hips X-Ray.",
  },

  "Infantogram": {
    findings:
      "• Bowel gas pattern is normal.\n" +
      "• No dilated bowel loops / air-fluid levels seen.\n" +
      "• No free gas under diaphragm seen.\n" +
      "• Bony skeleton appears normal.",
    impression: "Normal Infantogram. No significant abnormality detected.",
  },
};

export function getReportTemplate(bodyPart?: string | null): ReportTemplate | null {
  if (!bodyPart) return null;
  return TEMPLATES[bodyPart] ?? null;
}