class PaediatricAdapter {
    constructor() {
        this.id = "paediatric-adapter";
        this.kernel = null;
        this.protocols = {
            "etat": `*Emergency Triage Assessment and Treatment (ETAT)*:
1. **Airway & Breathing**: Check for obstruction, central cyanosis, severe respiratory distress.
2. **Circulation**: Check for cold hands, capillary refill >3s, weak/fast pulse (Shock).
3. **Coma/Convulsions**: Assess AVPU, check blood glucose.
4. **Dehydration**: Check for lethargy, sunken eyes, skin pinch (Severe Dehydration).`,
            
            "malaria": `*Malaria Protocols (5th Ed)*:
- **Uncomplicated**: Artemether-Lumefantrine (AL) twice daily for 3 days.
  - 5-14kg: 1 tab
  - 15-24kg: 2 tabs
  - 25-34kg: 3 tabs
  - >34kg: 4 tabs
- **Severe**: IV/IM Artesunate 2.4mg/kg (if >20kg) or 3.0mg/kg (if <20kg) at 0, 12, 24h then daily.`,

            "antibiotics": `*Antibiotic Dosages (IV/IM)*:
- **Ampicillin**: 50mg/kg every 6h.
- **Gentamicin**: 7.5mg/kg once daily (neonates: 3-5mg/kg).
- **Ceftriaxone**: 50-100mg/kg once daily (max 4g).
- **Benzyl Penicillin**: 50,000 units/kg every 6h.
- **Cloxacillin**: 50mg/kg every 6h.`,

            "emergency": `*Emergency Medications*:
- **Diazepam**: 0.5mg/kg rectal or 0.3mg/kg IV (Max 10mg).
- **Glucose (10%)**: 5ml/kg IV bolus for hypoglycemia.
- **Adrenaline (1:1000)**: 0.01mg/kg (0.01ml/kg) IM for anaphylaxis.
- **Fluid Bolus (Normal Saline)**: 20ml/kg over 30-60 min (Shock).`,

            "glucose": `*Glucose (10%) Protocol*:
- **Indication**: Hypoglycemia (Blood glucose <3.0 mmol/L).
- **Dosage**: 5 ml/kg of 10% Dextrose as an IV bolus.
- **Follow-up**: Re-check blood glucose after 30 mins; follow with maintenance fluids or feeding.`,

            "diazepam": `*Diazepam Protocol*:
- **Indication**: Active convulsions.
- **Dosage**: 
  - Rectal: 0.5 mg/kg (Max 10mg).
  - IV: 0.3 mg/kg given slowly over 2 mins (Max 10mg).
- **Frequency**: Can repeat once after 10 mins if seizures continue.`,

            "neonatal": `*Neonatal Care (≤28 days)*:
- **Sepsis**: Ampicillin (50mg/kg) + Gentamicin (3-5mg/kg).
- **Resuscitation**: Clear airway, stimulate, provide bag-mask ventilation if HR <100 or apnoeic.
- **Jaundice**: Assess using normograms; initiate phototherapy or exchange transfusion if indicated.`,

            "dehydration": `*Dehydration Management*:
- **Plan A**: Extra fluids, Zinc, continue feeding.
- **Plan B (ORS)**: 75ml/kg over 4 hours.
- **Plan C (IV Fluids)**: 100ml/kg Ringer's Lactate. 
  - <12 months: 30ml/kg in 1h, then 70ml/kg in 5h.
  - >12 months: 30ml/kg in 30m, then 70ml/kg in 2.5h.`,

            "pneumonia": `*Pneumonia Management*:
- **Non-severe**: Oral Amoxicillin 40-50mg/kg/dose twice daily for 5 days.
- **Severe**: IV Ampicillin (50mg/kg 6hly) + Gentamicin (7.5mg/kg daily).
- **Oxygen**: If SpO2 <90% (or <92% if high altitude).`,

            "convulsions": `*Treatment of Convulsions*:
1. **Diazepam**: 0.3mg/kg IV or 0.5mg/kg rectal.
2. **Phenobarbital**: 20mg/kg IV loading dose if seizures persist.
3. **Check Glucose**: Treat if <3.0 mmol/L.`
        };
    }

    async connect(kernelInstance) {
        this.kernel = kernelInstance;
    }

    async read(action) {
        if (action.type === "get_protocol") {
            const protocolName = action.payload.name.toLowerCase();
            // Map common aliases
            const aliasMap = {
                "triage": "etat",
                "dosage": "antibiotics",
                "drugs": "emergency",
                "newborn": "neonatal",
                "seizures": "convulsions"
            };
            const target = aliasMap[protocolName] || protocolName;
            return { success: true, protocol: this.protocols[target] || "Protocol not found." };
        }
        return { success: false, message: "Action not supported." };
    }

    async write(action) {
        return { success: false, message: "Write actions not yet implemented." };
    }

    async health() {
        return { status: "healthy", message: "Paediatric Adapter 5th Ed operational." };
    }
}

module.exports = PaediatricAdapter;
