import { AppDataSource } from '@config/database.config';

async function ensureAssignmentTable() {
  await AppDataSource.query(`CREATE TABLE IF NOT EXISTS user_routines (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    routine_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_user_routine (user_id, routine_id)
  )`);
}

export async function createRoutine(d:any){ await AppDataSource.query('INSERT INTO workout_routines (gym_id,name,description,duration_weeks,difficulty,is_active,created_by) VALUES (?,?,?,?,?,?,?)',[d.gym_id,d.name,d.description||null,d.duration_weeks||4,d.difficulty||'BEGINNER',true,d.created_by||null]); const rows=await AppDataSource.query('SELECT * FROM workout_routines WHERE gym_id=? AND name=? ORDER BY created_at DESC LIMIT 1',[d.gym_id,d.name]); return rows[0]; }
export async function listRoutines(gym_id:string){ return AppDataSource.query('SELECT * FROM workout_routines WHERE gym_id=? AND is_active=true',[gym_id]); }

export async function assignRoutine(uid:string,rid:string){
  await ensureAssignmentTable();
  await AppDataSource.query('INSERT IGNORE INTO user_routines (user_id, routine_id) VALUES (?,?)',[uid,rid]);
}
export async function getAssignments(uid:string){
  await ensureAssignmentTable();
  const rows = await AppDataSource.query('SELECT routine_id FROM user_routines WHERE user_id=? ORDER BY created_at DESC',[uid]);
  return rows.map((r:any) => r.routine_id);
}

export async function getAssignedRoutines(uid:string){
  await ensureAssignmentTable();
  return AppDataSource.query(
    `SELECT r.* FROM user_routines ur
     JOIN workout_routines r ON r.id = ur.routine_id
     WHERE ur.user_id=?
     ORDER BY ur.created_at DESC`,
    [uid]
  );
}

export async function addLog(d:any){ await AppDataSource.query('INSERT INTO workout_logs (user_id,gym_id,routine_id,exercise,sets,reps,weight) VALUES (?,?,?,?,?,?,?)',[d.user_id,d.gym_id,d.routine_id||null,d.exercise,d.sets||1,d.reps||1,d.weight||0]); const rows=await AppDataSource.query('SELECT * FROM workout_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 1',[d.user_id]); return rows[0]; }
export async function suggest(uid:string){ const rows=await AppDataSource.query('SELECT exercise, weight FROM workout_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 1',[uid]); if(!rows.length) return 'Registra tu primer ejercicio para recibir sugerencia.'; const {exercise,weight}=rows[0]; const next=(Number(weight)*1.05).toFixed(1); return `Proximo: incrementar carga 5% en ${exercise} a ${next} kg`; }
