const AnimalModel = require('../models/animalModel');
const HealthRecordModel = require('../models/healthRecordModel');
const VaccinationModel = require('../models/vaccinationModel');
const { isValidDate, sanitizePositiveInt, cleanString, escapeCsvCell } = require('../middleware/validators');

const ALLOWED_TYPES = [
  'total-animals',
  'animal-health',
  'vaccination-history',
  'upcoming-vaccinations',
  'overdue-vaccinations',
  'monthly-health'
];

async function fetchReportData(userId, reportType, { startDate, endDate, animalId }) {
  if (reportType === 'total-animals') {
    let rows = await AnimalModel.findAll(userId);
    if (animalId) rows = rows.filter((a) => a.id === animalId);
    if (startDate) rows = rows.filter((a) => a.registration_date >= startDate);
    if (endDate) rows = rows.filter((a) => a.registration_date <= endDate);
    return {
      title: 'Total Animals Report',
      columns: ['Animal ID', 'Name', 'Type', 'Breed', 'Gender', 'Age', 'Weight (kg)', 'Tag Number', 'Owner', 'Health Status', 'Registered'],
      rows: rows.map((a) => [
        a.animal_code, a.animal_name, a.animal_type, a.breed, a.gender,
        a.age || '-', a.weight_kg !== null ? a.weight_kg : '-', a.tag_number,
        a.owner_name, a.health_status, a.registration_date
      ]),
      raw: rows
    };
  }

  if (reportType === 'animal-health') {
    const rows = await HealthRecordModel.findAll(userId, { startDate, endDate, animalId });
    return {
      title: 'Animal Health Report',
      columns: ['Animal ID', 'Animal Name', 'Exam Date', 'Disease', 'Symptoms', 'Diagnosis', 'Treatment', 'Medicines', 'Doctor', 'Status', 'Next Checkup'],
      rows: rows.map((r) => [
        r.animal_code, r.animal_name, r.examination_date, r.disease_name || '-',
        r.symptoms, r.diagnosis, r.treatment_given, r.medicines_prescribed || '-',
        r.doctor_name, r.health_status, r.next_checkup_date || '-'
      ]),
      raw: rows
    };
  }

  if (reportType === 'vaccination-history' || reportType === 'upcoming-vaccinations' || reportType === 'overdue-vaccinations') {
    const statusFilter =
      reportType === 'upcoming-vaccinations' ? 'Upcoming' :
      reportType === 'overdue-vaccinations' ? 'Overdue' : '';

    const rows = await VaccinationModel.findAll(userId, {
      status: statusFilter,
      startDate,
      endDate,
      animalId
    });

    const titleMap = {
      'vaccination-history': 'Vaccination History Report',
      'upcoming-vaccinations': 'Upcoming Vaccination Report',
      'overdue-vaccinations': 'Overdue Vaccination Report'
    };

    return {
      title: titleMap[reportType],
      columns: ['Animal ID', 'Animal Name', 'Vaccine', 'Disease Prevented', 'Vaccination Date', 'Next Due Date', 'Dose', 'Doctor', 'Status'],
      rows: rows.map((v) => [
        v.animal_code, v.animal_name, v.vaccine_name, v.disease_prevented,
        v.vaccination_date, v.next_due_date || '-', v.vaccine_dose,
        v.doctor_name, v.vaccination_status
      ]),
      raw: rows
    };
  }

  // monthly-health
  const rows = await HealthRecordModel.getMonthlyStats(userId, { startDate, endDate, animalId });
  return {
    title: 'Monthly Health Statistics Report',
    columns: ['Month', 'Total Checkups', 'Healthy', 'Sick', 'Under Treatment', 'Recovered'],
    rows: rows.map((m) => [
      m.month, Number(m.total_checkups), Number(m.healthy_count),
      Number(m.sick_count), Number(m.treatment_count), Number(m.recovered_count)
    ]),
    raw: rows
  };
}

const ReportController = {
  async getReport(req, res, next) {
    try {
      const reportType = cleanString(req.params.type, 50);
      if (!ALLOWED_TYPES.includes(reportType)) {
        return res.status(400).json({ success: false, message: 'Invalid report type requested.' });
      }
      const startDate = isValidDate(req.query.startDate) ? req.query.startDate : '';
      const endDate = isValidDate(req.query.endDate) ? req.query.endDate : '';
      const animalId = sanitizePositiveInt(req.query.animalId);

      const report = await fetchReportData(req.session.userId, reportType, { startDate, endDate, animalId });
      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  },

  async exportCsv(req, res, next) {
    try {
      const reportType = cleanString(req.params.type, 50);
      if (!ALLOWED_TYPES.includes(reportType)) {
        return res.status(400).json({ success: false, message: 'Invalid report type requested.' });
      }
      const startDate = isValidDate(req.query.startDate) ? req.query.startDate : '';
      const endDate = isValidDate(req.query.endDate) ? req.query.endDate : '';
      const animalId = sanitizePositiveInt(req.query.animalId);

      const report = await fetchReportData(req.session.userId, reportType, { startDate, endDate, animalId });

      const csvLines = [
        report.columns.map(escapeCsvCell).join(','),
        ...report.rows.map((row) => row.map(escapeCsvCell).join(','))
      ];
      const csvContent = csvLines.join('\r\n');
      const fileName = `${reportType}-${new Date().toISOString().slice(0, 10)}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.send(csvContent);
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = ReportController;
