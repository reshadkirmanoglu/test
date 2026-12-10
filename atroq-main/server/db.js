// server/db.js
// SQLite database using Node 22+ built-in DatabaseSync
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_AZERBAIJAN_DISTRICTS, INITIAL_AZERBAIJAN_SCHOOLS } from './azerbaijanSchoolsSeed.js';
import { seedStatisticalDatasets } from './statisticalSeeder.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'edunex.sqlite');
export const db = new DatabaseSync(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'teacher', -- teacher, student, admin
      school TEXT,
      status TEXT NOT NULL DEFAULT 'active', -- active, inactive, suspended
      is_pro INTEGER NOT NULL DEFAULT 0,
      pro_expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      package_name TEXT NOT NULL, -- 1-month, 3-months, 6-months, 12-months
      duration_months INTEGER NOT NULL,
      amount_azn REAL NOT NULL,
      started_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ActivationCodes (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      duration_months INTEGER NOT NULL,
      amount_azn REAL NOT NULL,
      is_used INTEGER NOT NULL DEFAULT 0,
      used_by_user_id TEXT,
      used_by_name TEXT,
      used_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Classes (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      name TEXT NOT NULL,
      grade INTEGER NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Students (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      class_id TEXT,
      full_name TEXT NOT NULL,
      student_number TEXT,
      phone TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS QuestionBanks (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      name TEXT NOT NULL,
      subject TEXT,
      topic TEXT,
      grade INTEGER,
      description TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Questions (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      bank_id TEXT,
      exam_model TEXT,
      subject TEXT NOT NULL,
      topic TEXT,
      grade INTEGER,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'single_choice', -- single_choice, multiple_choice, true_false, matching, fill_blank, open_ended, numeric
      options_json TEXT, -- JSON array of options
      correct_answer TEXT, -- option id, key, or value
      points REAL NOT NULL DEFAULT 1,
      explanation TEXT,
      image_url TEXT,
      graph_data_json TEXT,
      order_index INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Tests (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      title TEXT NOT NULL,
      exam_model TEXT NOT NULL,
      grade_group TEXT,
      subject TEXT NOT NULL,
      topic TEXT,
      duration_minutes INTEGER NOT NULL DEFAULT 45,
      total_questions INTEGER NOT NULL DEFAULT 0,
      total_points REAL NOT NULL DEFAULT 100,
      grading_rule TEXT DEFAULT 'standard', -- standard, negative_penalty, proportional
      start_time TEXT,
      end_time TEXT,
      result_display_mode TEXT DEFAULT 'immediate', -- immediate, after_deadline, manual
      test_mode TEXT DEFAULT 'interactive', -- interactive, answered
      status TEXT NOT NULL DEFAULT 'draft', -- draft, published, ongoing, completed, archived
      test_type TEXT DEFAULT 'standard', -- standard, ai, omr
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (teacher_id) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS TestQuestions (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      points REAL NOT NULL DEFAULT 1,
      FOREIGN KEY (test_id) REFERENCES Tests(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES Questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ShareLinks (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      unique_code TEXT UNIQUE NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      max_attempts INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (test_id) REFERENCES Tests(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS TestSessions (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      student_id TEXT,
      student_name TEXT NOT NULL,
      student_surname TEXT NOT NULL,
      class_name TEXT,
      started_at TEXT NOT NULL,
      completed_at TEXT,
      status TEXT NOT NULL DEFAULT 'in_progress', -- in_progress, completed, timed_out
      score REAL DEFAULT 0,
      percentage REAL DEFAULT 0,
      correct_count INTEGER DEFAULT 0,
      incorrect_count INTEGER DEFAULT 0,
      blank_count INTEGER DEFAULT 0,
      duration_seconds INTEGER DEFAULT 0,
      FOREIGN KEY (test_id) REFERENCES Tests(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS StudentAnswers (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      selected_answer TEXT,
      is_correct INTEGER DEFAULT 0,
      answered_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES TestSessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS AuditLogs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_name TEXT,
      action TEXT NOT NULL,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS SystemSettings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Column migrations
  try { db.exec("ALTER TABLE Tests ADD COLUMN pdf_url TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN answer_key_json TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN is_listening INTEGER DEFAULT 0;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN audio_url TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN audio_title TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN listening_play_limit INTEGER DEFAULT 2;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN listening_passage TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Tests ADD COLUMN listening_question_range TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN is_listening INTEGER DEFAULT 0;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN listening_passage TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN listening_audio_url TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN situation_text TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN situation_keywords_json TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN situation_synonyms_json TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN situation_grading_mode TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Questions ADD COLUMN situation_model_answer TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE TestSessions ADD COLUMN district TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE TestSessions ADD COLUMN school TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE TestSessions ADD COLUMN grade TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE TestSessions ADD COLUMN monitoring_period TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE TestSessions ADD COLUMN utis_code TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Users ADD COLUMN district TEXT;"); } catch (e) {}
  try { db.exec("ALTER TABLE Users ADD COLUMN utis_code TEXT;"); } catch (e) {}

  // Schools table for centralized school management (Tələb 3)
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS Schools (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        district TEXT NOT NULL,
        settlement TEXT,
        utis_code TEXT,
        school_type TEXT DEFAULT 'tam_orta',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        UNIQUE(name, district)
      );
    `);
  } catch (e) {}

  try {
    db.exec("ALTER TABLE Tests ADD COLUMN test_type TEXT DEFAULT 'standard';");
  } catch (e) {}

  // UTIS Şagird Bazası Cədvəlləri və Sütun Miqrasiyaları
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS ImportHistory (
        id TEXT PRIMARY KEY,
        file_name TEXT NOT NULL,
        total_rows INTEGER NOT NULL DEFAULT 0,
        imported_count INTEGER NOT NULL DEFAULT 0,
        updated_count INTEGER NOT NULL DEFAULT 0,
        skipped_count INTEGER NOT NULL DEFAULT 0,
        imported_by TEXT,
        created_at TEXT NOT NULL
      );
    `);
  } catch (e) {}

  try {
    const qCols = db.prepare("PRAGMA table_info(Questions)").all().map(c => c.name);
    if (!qCols.includes('video_url')) db.exec("ALTER TABLE Questions ADD COLUMN video_url TEXT;");
  } catch (e) {}

  try {
    const studentCols = db.prepare("PRAGMA table_info(Students)").all().map(c => c.name);
    if (!studentCols.includes('first_name')) db.exec("ALTER TABLE Students ADD COLUMN first_name TEXT;");
    if (!studentCols.includes('last_name')) db.exec("ALTER TABLE Students ADD COLUMN last_name TEXT;");
    if (!studentCols.includes('father_name')) db.exec("ALTER TABLE Students ADD COLUMN father_name TEXT;");
    if (!studentCols.includes('utis_code')) db.exec("ALTER TABLE Students ADD COLUMN utis_code TEXT;");
    if (!studentCols.includes('fin_code')) db.exec("ALTER TABLE Students ADD COLUMN fin_code TEXT;");
    if (!studentCols.includes('grade_class')) db.exec("ALTER TABLE Students ADD COLUMN grade_class TEXT;");
    if (!studentCols.includes('school_name')) db.exec("ALTER TABLE Students ADD COLUMN school_name TEXT;");
    if (!studentCols.includes('is_archived')) db.exec("ALTER TABLE Students ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0;");
    if (!studentCols.includes('archived_at')) db.exec("ALTER TABLE Students ADD COLUMN archived_at TEXT;");
    if (!studentCols.includes('updated_at')) db.exec("ALTER TABLE Students ADD COLUMN updated_at TEXT;");
    if (!studentCols.includes('district')) db.exec("ALTER TABLE Students ADD COLUMN district TEXT;");
    if (!studentCols.includes('settlement')) db.exec("ALTER TABLE Students ADD COLUMN settlement TEXT;");
    if (!studentCols.includes('school_id')) db.exec("ALTER TABLE Students ADD COLUMN school_id TEXT;");
    if (!studentCols.includes('password_hash')) db.exec("ALTER TABLE Students ADD COLUMN password_hash TEXT;");
    if (!studentCols.includes('must_change_password')) db.exec("ALTER TABLE Students ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 1;");
    if (!studentCols.includes('student_code')) db.exec("ALTER TABLE Students ADD COLUMN student_code TEXT;");
  } catch (e) {}

  // Users əlavə sütunlar + Paketlər, Ödənişlər, Şifrə Sıfırlama cədvəlləri
  try {
    const userCols = db.prepare("PRAGMA table_info(Users)").all().map(c => c.name);
    if (!userCols.includes('first_name')) db.exec("ALTER TABLE Users ADD COLUMN first_name TEXT;");
    if (!userCols.includes('last_name')) db.exec("ALTER TABLE Users ADD COLUMN last_name TEXT;");
    if (!userCols.includes('district')) db.exec("ALTER TABLE Users ADD COLUMN district TEXT;");
    if (!userCols.includes('utis_code')) db.exec("ALTER TABLE Users ADD COLUMN utis_code TEXT;");
    if (!userCols.includes('must_change_password')) db.exec("ALTER TABLE Users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;");

    db.exec(`
      CREATE TABLE IF NOT EXISTS Packages (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        duration_months INTEGER NOT NULL,
        price_azn REAL NOT NULL,
        description TEXT,
        is_active INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS Payments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_name TEXT,
        user_email TEXT,
        package_id TEXT,
        duration_months INTEGER NOT NULL,
        amount_azn REAL NOT NULL,
        method TEXT DEFAULT 'manual',
        status TEXT NOT NULL DEFAULT 'pending',
        note TEXT,
        created_at TEXT NOT NULL,
        approved_at TEXT
      );

      CREATE TABLE IF NOT EXISTS PasswordResets (
        id TEXT PRIMARY KEY,
        identifier TEXT NOT NULL,
        code TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);

    const pkgCnt = db.prepare("SELECT COUNT(*) as c FROM Packages").get().c;
    if (pkgCnt === 0) {
      const insertPkg = db.prepare("INSERT INTO Packages (id, title, duration_months, price_azn, description, is_active) VALUES (?, ?, ?, ?, ?, 1)");
      insertPkg.run('pkg-1', '1 Aylıq Premium', 1, 7, 'Limitsiz test, limitsiz sual, AI, PDF və OMR', );
      insertPkg.run('pkg-3', '3 Aylıq Premium', 3, 20, 'Limitsiz test, limitsiz sual, AI, PDF və OMR');
      insertPkg.run('pkg-6', '6 Aylıq Premium', 6, 40, 'Limitsiz test, limitsiz sual, AI, PDF və OMR');
      insertPkg.run('pkg-12', '12 Aylıq Premium', 12, 60, 'Limitsiz test, limitsiz sual, AI, PDF və OMR');
    }

    // Pulsuz və Ödənişli (5 AZN) Testlər Sistemi: Tests sütunları + TestPurchases cədvəli
    const testCols = db.prepare("PRAGMA table_info(Tests)").all().map(c => c.name);
    if (!testCols.includes('is_paid')) db.exec("ALTER TABLE Tests ADD COLUMN is_paid INTEGER NOT NULL DEFAULT 0;");
    if (!testCols.includes('price_azn')) db.exec("ALTER TABLE Tests ADD COLUMN price_azn REAL NOT NULL DEFAULT 0;");
    if (!testCols.includes('sale_active')) db.exec("ALTER TABLE Tests ADD COLUMN sale_active INTEGER NOT NULL DEFAULT 1;");
    if (!testCols.includes('description')) db.exec("ALTER TABLE Tests ADD COLUMN description TEXT;");

    db.exec(`
      CREATE TABLE IF NOT EXISTS TestPurchases (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        student_name TEXT,
        student_email TEXT,
        test_id TEXT NOT NULL,
        test_title TEXT,
        amount_azn REAL NOT NULL DEFAULT 5,
        transaction_id TEXT UNIQUE NOT NULL,
        provider TEXT DEFAULT 'unconfigured',
        payment_method TEXT DEFAULT 'card',
        status TEXT NOT NULL DEFAULT 'pending',
        provider_payload TEXT,
        created_at TEXT NOT NULL,
        paid_at TEXT
      );
    `);
  } catch (e) {}

  // UTİS və Dinamik Ölkə Məktəb-Şagird Bazası Cədvəlləri
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS Districts (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        region_type TEXT DEFAULT 'rayon',
        parent_region TEXT DEFAULT 'Naxçıvan MR',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS Settlements (
        id TEXT PRIMARY KEY,
        district_id TEXT NOT NULL,
        name TEXT NOT NULL,
        settlement_type TEXT DEFAULT 'kend',
        created_at TEXT NOT NULL,
        UNIQUE(district_id, name)
      );

      CREATE TABLE IF NOT EXISTS UtisSettings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS UtisSyncHistory (
        id TEXT PRIMARY KEY,
        sync_type TEXT NOT NULL,
        status TEXT NOT NULL,
        total_synced INTEGER NOT NULL DEFAULT 0,
        new_added INTEGER NOT NULL DEFAULT 0,
        updated_count INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL
      );
    `);

    // Ensure Schools has settlement column
    const schoolCols = db.prepare("PRAGMA table_info(Schools)").all().map(c => c.name);
    if (!schoolCols.includes('settlement')) db.exec("ALTER TABLE Schools ADD COLUMN settlement TEXT;");
  } catch (e) {
    console.error('Error creating UTIS tables:', e);
  }

  // Sınaq İmtahanları (Naxçıvan MR Təhsil Nazirliyi Sınaq İmtahanı İnteqrasiyası)
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS MinistryExamSettings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS MinistryExamResults (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        student_name TEXT NOT NULL,
        student_surname TEXT,
        utis_code TEXT NOT NULL,
        grade TEXT NOT NULL,
        exam_id TEXT NOT NULL,
        exam_title TEXT NOT NULL,
        score REAL,
        details_json TEXT,
        status TEXT NOT NULL,
        error_message TEXT,
        fetched_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_ministry_student_exam ON MinistryExamResults(student_id, exam_id);
    `);

    // Sütun yeniləmələri (school_name, district, source_type)
    const merCols = db.prepare("PRAGMA table_info(MinistryExamResults)").all().map(c => c.name);
    if (!merCols.includes('school_name')) db.exec("ALTER TABLE MinistryExamResults ADD COLUMN school_name TEXT;");
    if (!merCols.includes('district')) db.exec("ALTER TABLE MinistryExamResults ADD COLUMN district TEXT;");
    if (!merCols.includes('source_type')) db.exec("ALTER TABLE MinistryExamResults ADD COLUMN source_type TEXT;");

    // İlkin tənzimləmə: https://nmr.edu.az/search-live-exam-result
    const existingUrl = db.prepare("SELECT value FROM MinistryExamSettings WHERE key = 'exam_source_url'").get();
    if (!existingUrl) {
      db.prepare(`
        INSERT INTO MinistryExamSettings (key, value, updated_at)
        VALUES ('exam_source_url', 'https://nmr.edu.az/search-live-exam-result', datetime('now'))
      `).run();
    }

    // ==========================================
    // STATİSTİK MƏLUMATLAR VƏ EXCEL İMPORT BAZASI
    // ==========================================
    db.exec(`
      CREATE TABLE IF NOT EXISTS StatisticalDatasets (
        id TEXT PRIMARY KEY,
        institution_id TEXT NOT NULL,
        institution_name TEXT NOT NULL,
        institution_type TEXT NOT NULL, -- 'orta' | 'ali'
        district TEXT NOT NULL,
        year TEXT NOT NULL,
        metric_type TEXT NOT NULL,
        metric_label TEXT NOT NULL,
        total_count REAL NOT NULL,
        sub_count_1 REAL DEFAULT 0,
        sub_count_2 REAL DEFAULT 0,
        calculated_rate REAL DEFAULT 0,
        details_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_stat_query ON StatisticalDatasets(institution_type, year, district, metric_type);

      CREATE TABLE IF NOT EXISTS StatisticalImportLogs (
        id TEXT PRIMARY KEY,
        file_name TEXT NOT NULL,
        institution_type TEXT NOT NULL,
        year TEXT NOT NULL,
        total_rows INTEGER NOT NULL,
        valid_rows INTEGER NOT NULL,
        error_rows INTEGER NOT NULL,
        mode TEXT NOT NULL,
        imported_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS VideoLessons (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        grade TEXT NOT NULL,
        topic TEXT NOT NULL,
        subtopic TEXT,
        lesson_goal TEXT,
        extra_prompt TEXT,
        duration_seconds INTEGER NOT NULL DEFAULT 60,
        aspect_ratio TEXT NOT NULL DEFAULT '16:9',
        visual_style TEXT NOT NULL DEFAULT '3d_animation',
        voice_option TEXT NOT NULL DEFAULT 'female',
        status TEXT NOT NULL DEFAULT 'draft',
        script_json TEXT NOT NULL,
        video_url TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS EducationalMedia (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        teacher_name TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        grade TEXT NOT NULL DEFAULT 'Ümumi',
        format TEXT NOT NULL DEFAULT 'reel',
        content_type TEXT NOT NULL DEFAULT 'lesson_explanation',
        summary TEXT,
        slides_json TEXT NOT NULL DEFAULT '[]',
        video_url TEXT,
        thumbnail_url TEXT,
        duration_label TEXT DEFAULT '01:00',
        linked_test_id TEXT,
        linked_test_title TEXT,
        linked_share_code TEXT,
        likes_count INTEGER NOT NULL DEFAULT 0,
        views_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS RfoTests (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        grade TEXT NOT NULL,
        stage TEXT NOT NULL DEFAULT 'Rayon/Şəhər mərhələsi',
        question_count INTEGER NOT NULL DEFAULT 25,
        duration_minutes INTEGER NOT NULL DEFAULT 90,
        open_at TEXT,
        close_at TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        is_approved INTEGER NOT NULL DEFAULT 0,
        questions_json TEXT NOT NULL DEFAULT '[]',
        created_by TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS RfoResults (
        id TEXT PRIMARY KEY,
        rfo_test_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        student_name TEXT NOT NULL,
        subject TEXT NOT NULL,
        grade TEXT NOT NULL,
        score REAL NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        wrong_count INTEGER NOT NULL DEFAULT 0,
        total_questions INTEGER NOT NULL DEFAULT 0,
        percentage REAL NOT NULL DEFAULT 0,
        submitted_at TEXT NOT NULL,
        UNIQUE(rfo_test_id, student_id)
      );

      CREATE TABLE IF NOT EXISTS StorePurchases (
        id TEXT PRIMARY KEY,
        test_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        user_name TEXT,
        amount REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'confirmed',
        purchased_at TEXT NOT NULL,
        UNIQUE(test_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS SteamProjects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        subject TEXT NOT NULL,
        difficulty TEXT NOT NULL DEFAULT 'Orta',
        description TEXT NOT NULL,
        purpose TEXT,
        steps_json TEXT,
        materials_json TEXT,
        teacher_id TEXT NOT NULL,
        teacher_name TEXT,
        assignment_type TEXT DEFAULT 'individual',
        assigned_to_json TEXT,
        is_published INTEGER DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS SteamSubmissions (
        id TEXT PRIMARY KEY,
        project_id TEXT,
        project_title TEXT NOT NULL,
        category TEXT NOT NULL,
        student_id TEXT NOT NULL,
        student_name TEXT NOT NULL,
        description TEXT NOT NULL,
        attachment_url TEXT,
        attachment_type TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        score_creativity INTEGER,
        score_scientific INTEGER,
        score_technical INTEGER,
        score_practical INTEGER,
        score_teamwork INTEGER,
        score_presentation INTEGER,
        total_score REAL,
        teacher_feedback TEXT,
        evaluated_by TEXT,
        evaluated_at TEXT,
        is_archived INTEGER DEFAULT 0,
        submitted_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS SteamCompetitions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        scope TEXT NOT NULL DEFAULT 'Məktəbdaxili',
        category TEXT NOT NULL,
        deadline TEXT,
        description TEXT,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_lessons (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        grade TEXT NOT NULL,
        subject TEXT NOT NULL,
        unit TEXT DEFAULT '',
        topic TEXT NOT NULL,
        content_json TEXT NOT NULL,
        teacher_id TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_video_jobs (
        id TEXT PRIMARY KEY,
        lesson_id TEXT,
        title TEXT NOT NULL,
        grade TEXT NOT NULL,
        subject TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL DEFAULT 60,
        status TEXT NOT NULL DEFAULT 'ready',
        script_json TEXT NOT NULL,
        video_url TEXT DEFAULT '',
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS lesson_assignments (
        id TEXT PRIMARY KEY,
        lesson_id TEXT NOT NULL,
        grade TEXT NOT NULL,
        subject TEXT NOT NULL,
        teacher_id TEXT NOT NULL,
        teacher_name TEXT NOT NULL,
        due_date TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_providers_config (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        is_free_tier INTEGER NOT NULL DEFAULT 1,
        free_limit TEXT NOT NULL DEFAULT '',
        credits_used INTEGER NOT NULL DEFAULT 0,
        estimated_cost_usd REAL NOT NULL DEFAULT 0,
        enabled INTEGER NOT NULL DEFAULT 1,
        languages_json TEXT NOT NULL DEFAULT '["az-AZ","en","ru"]',
        last_status TEXT NOT NULL DEFAULT 'not_configured',
        last_error TEXT DEFAULT '',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS LessonPlans (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        teacher_name TEXT NOT NULL DEFAULT '',
        school_name TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        grade TEXT NOT NULL DEFAULT '',
        subject TEXT NOT NULL DEFAULT '',
        topic TEXT NOT NULL DEFAULT '',
        academic_year TEXT NOT NULL DEFAULT '',
        lesson_date TEXT NOT NULL DEFAULT '',
        duration_minutes INTEGER NOT NULL DEFAULT 45,
        status TEXT NOT NULL DEFAULT 'draft',
        is_template INTEGER NOT NULL DEFAULT 0,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_opened_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_lesson_plans_teacher
        ON LessonPlans (teacher_id, updated_at DESC);

      CREATE TABLE IF NOT EXISTS LessonPlanTemplates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'general',
        scope TEXT NOT NULL DEFAULT 'personal', -- system, subject, grade, personal
        teacher_id TEXT DEFAULT NULL,
        grades_json TEXT NOT NULL DEFAULT '["*"]',
        subjects_json TEXT NOT NULL DEFAULT '["*"]',
        purpose TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        duration_minutes INTEGER NOT NULL DEFAULT 45,
        lesson_type TEXT NOT NULL DEFAULT '',
        template_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_lesson_plan_templates_scope
        ON LessonPlanTemplates (scope, teacher_id, updated_at DESC);
    `);
  } catch (e) {
    console.error('Error initializing MinistryExam tables:', e);
  }

  seedInitialData();
  seedUtisData();
  repairExistingTests();
  seedStatisticalDatasets(db);
}

// UTİS və Ölkə üzrə Rayon, Məktəb və Şagird Bazasının İlkin Doldurulması
function seedUtisData() {
  try {
    const now = new Date().toISOString();

    // 1. Naxçıvan Muxtar Respublikasının 8 Rayon və Şəhərinin Doldurulması
    const validDistrictNames = ALL_AZERBAIJAN_DISTRICTS.map(d => d.name);
    
    // Tələb: Yalnız Naxçıvan şəhəri və Naxçıvan rayonları saxlanılsın, digərləri silinsin
    db.prepare(`DELETE FROM Districts WHERE name NOT IN (${validDistrictNames.map(() => '?').join(',')})`).run(...validDistrictNames);
    db.prepare(`DELETE FROM Schools WHERE district NOT IN (${validDistrictNames.map(() => '?').join(',')})`).run(...validDistrictNames);

    const insDist = db.prepare('INSERT OR REPLACE INTO Districts (id, name, region_type, parent_region, created_at) VALUES (?, ?, ?, ?, ?)');
    for (const d of ALL_AZERBAIJAN_DISTRICTS) {
      insDist.run(d.id, d.name, d.type || 'rayon', d.parent || 'Naxçıvan MR', now);
    }

    // 2. Yaşayış Məntəqələrinin Doldurulması (kənd, qəsəbə sözləri təmizlənmiş)
    db.exec(`DELETE FROM Settlements WHERE district_id NOT LIKE 'dist-%' OR district_id IN ('dist-baki-umum', 'dist-baki-sabuncu', 'dist-baki-qaradag', 'dist-baki-xezer', 'dist-baki-yasamal', 'dist-baki-nesimi', 'dist-baki-sebail', 'dist-baki-nerimanov', 'dist-baki-xetai', 'dist-baki-nizami', 'dist-baki-suraxani', 'dist-baki-bineqedi', 'dist-baki-pirallahi', 'dist-abseron', 'dist-sumqayit', 'dist-xizi', 'dist-gence', 'dist-agsu');`);
    
    const settlements = [
      { id: 'sett-cehri', district_id: 'dist-babek', name: 'Cəhri', type: 'qesebe' },
      { id: 'sett-sixmahmud', district_id: 'dist-babek', name: 'Şıxmahmud', type: 'kend' },
      { id: 'sett-nehrem', district_id: 'dist-babek', name: 'Nehrəm', type: 'kend' },
      { id: 'sett-qahab', district_id: 'dist-babek', name: 'Qahab', type: 'kend' },
      { id: 'sett-sirab', district_id: 'dist-babek', name: 'Sirab', type: 'kend' },
      { id: 'sett-zeyneddin', district_id: 'dist-babek', name: 'Zeynəddin', type: 'kend' },
      { id: 'sett-vayxir', district_id: 'dist-babek', name: 'Vayxır', type: 'kend' },
      { id: 'sett-kultepe', district_id: 'dist-babek', name: 'Kültəpə', type: 'kend' },
      { id: 'sett-mahmudkend', district_id: 'dist-serur', name: 'Mahmudkənd', type: 'kend' },
      { id: 'sett-yengice', district_id: 'dist-serur', name: 'Yengicə', type: 'kend' },
      { id: 'sett-cercibogan', district_id: 'dist-serur', name: 'Çərçiboğan', type: 'kend' },
      { id: 'sett-demirci', district_id: 'dist-serur', name: 'Dəmirçi', type: 'kend' },
      { id: 'sett-ordubad-m', district_id: 'dist-ordubad', name: 'Ordubad mərkəz', type: 'seher_merkezi' },
      { id: 'sett-venend', district_id: 'dist-ordubad', name: 'Vənənd', type: 'kend' },
      { id: 'sett-deste', district_id: 'dist-ordubad', name: 'Dəstə', type: 'kend' },
      { id: 'sett-nax-merkez', district_id: 'dist-naxcivan', name: 'Naxçıvan mərkəz', type: 'seher_merkezi' },
      { id: 'sett-aliabad', district_id: 'dist-naxcivan', name: 'Əliabad', type: 'qesebe' },
      { id: 'sett-qivraq', district_id: 'dist-kengerli', name: 'Qıvraq', type: 'qesebe' },
      { id: 'sett-heydarabad', district_id: 'dist-sederek', name: 'Heydərabad', type: 'qesebe' },
      { id: 'sett-badamli', district_id: 'dist-sahbuz', name: 'Badamlı', type: 'qesebe' },
    ];

    const insSett = db.prepare('INSERT OR REPLACE INTO Settlements (id, district_id, name, settlement_type, created_at) VALUES (?, ?, ?, ?, ?)');
    for (const s of settlements) {
      insSett.run(s.id, s.district_id, s.name, s.type, now);
    }

    // 3. Məktəblərin Doldurulması (Yalnız Naxçıvan Məktəbləri)
    const insSchool = db.prepare(`
      INSERT INTO Schools (id, name, district, settlement, utis_code, school_type, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        district = excluded.district,
        settlement = excluded.settlement,
        utis_code = excluded.utis_code,
        school_type = excluded.school_type
    `);
    for (const s of INITIAL_AZERBAIJAN_SCHOOLS) {
      try {
        insSchool.run(s.id, s.name, s.district, s.settlement, s.utis_code, s.type, 'active', now);
      } catch (err) {
        // Continue
      }
    }

    // 4. Şagirdlərin Məktəb və Rayonuna bağlanması: Yalnız dəqiq təsdiqlənmiş məlumatlar saxlanılır, heç bir saxta və ya default məktəb təyin edilmir.

    // 5. UTİS Tənzimləmələri (UtisSettings)
    const utisSettingCheck = db.prepare("SELECT value FROM UtisSettings WHERE key = 'api_url'").get();
    if (!utisSettingCheck) {
      const insSetting = db.prepare('INSERT OR REPLACE INTO UtisSettings (key, value, updated_at) VALUES (?, ?, ?)');
      insSetting.run('api_url', 'https://utis.edu.az/api/v1', now);
      insSetting.run('organization_code', 'ATROQ-AZ-2026', now);
      insSetting.run('auth_status', 'pending_official_permission', now);
      insSetting.run('exam_source_url', 'https://nmr.edu.az/search-live-exam-result', now);
      insSetting.run('auth_notice', 'Elm və Təhsil Nazirliyinin rəsmi icazəsi və mərkəzləşdirilmiş API açarı gözlənilir. Dövlət təhlükəsizlik qaydalarına əsasən UTİS sisteminə birbaşa çıxış rəsmi dövlət müqaviləsi və akkreditasiya tələb edir. Sistem inteqrasiyaya tam hazırdır. Alternativ olaraq rəsmi Excel idxalı və canlı sınaq imtahanı sorğuları aktiv işləyir.', now);
    }
  } catch (err) {
    console.error('Error seeding UTIS data:', err);
  }
}

// Ensure demo questions, sample tests and repair any empty tests
function repairExistingTests() {
  // Clean system state - no mock questions or tests generated
}

// Seed demo users, activation codes, sample tests, and question bank
function seedInitialData() {
  const userCheck = db.prepare('SELECT COUNT(*) as count FROM Users').get();
  if (userCheck.count > 0) return;

  const now = new Date().toISOString();
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  // Insert Admin
  db.prepare(`
    INSERT INTO Users (id, email, password_hash, full_name, phone, role, school, status, is_pro, pro_expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'usr-admin-1',
    'admin@edunex.az',
    'admin123',
    'Administrator',
    '+994 50 111 22 33',
    'admin',
    'ATROQ Education Mərkəzi',
    'active',
    1,
    nextYear,
    now
  );

  // Insert Teacher
  db.prepare(`
    INSERT INTO Users (id, email, password_hash, full_name, phone, role, school, status, is_pro, pro_expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'usr-teacher-1',
    'muellim@edunex.az',
    'muellim123',
    'Müəllim',
    '+994 50 345 67 89',
    'teacher',
    'Məktəb',
    'active',
    1,
    nextYear,
    now
  );

  // Insert Student
  db.prepare(`
    INSERT INTO Users (id, email, password_hash, full_name, phone, role, school, status, is_pro, pro_expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'usr-student-1',
    'sagird@edunex.az',
    'sagird123',
    'Şagird',
    '+994 55 987 65 43',
    'student',
    'Məktəb',
    'active',
    0,
    null,
    now
  );

  // Insert Activation Codes for PRO subscriptions
  const codes = [
    { code: 'EDX-PRO1-9842', months: 1, azn: 7 },
    { code: 'EDX-PRO3-7721', months: 3, azn: 20 },
    { code: 'EDX-PRO6-5543', months: 6, azn: 40 },
    { code: 'EDX-PRO12-1109', months: 12, azn: 60 },
  ];

  for (const c of codes) {
    db.prepare(`
      INSERT INTO ActivationCodes (id, code, duration_months, amount_azn, is_used, created_at)
      VALUES (?, ?, ?, ?, 0, ?)
    `).run('code-' + Math.random().toString(36).substring(2, 9), c.code, c.months, c.azn, now);
  }

  // Audit log
  db.prepare(`
    INSERT INTO AuditLogs (id, user_id, user_name, action, details, ip_address, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('log-1', 'usr-admin-1', 'Administrator', 'Sistem başlanğıcı', 'İlkin sistem quraşdırılması tamamlandı', '127.0.0.1', now);
}
