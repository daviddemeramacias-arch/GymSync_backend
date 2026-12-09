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

export async function createRoutine(d:any){
  const weight = d.target_weight_kg ?? d.weight_kg ?? d.weight ?? null;
  await AppDataSource.query(
    'INSERT INTO workout_routines (gym_id,name,description,exercise,sets_count,reps_count,target_weight_kg,duration_weeks,difficulty,is_active,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [d.gym_id,d.name,d.description||null,d.exercise||null,d.sets_count ?? d.sets ?? 3,d.reps_count ?? d.reps ?? 12, weight === '' ? null : weight, d.duration_weeks||4,d.difficulty||'BEGINNER',true,d.created_by||null]
  );
  const rows=await AppDataSource.query('SELECT * FROM workout_routines WHERE gym_id=? AND name=? ORDER BY created_at DESC LIMIT 1',[d.gym_id,d.name]);
  return rows[0];
}
export async function listRoutines(gym_id:string){ return AppDataSource.query('SELECT * FROM workout_routines WHERE gym_id=? AND is_active=true ORDER BY created_at DESC',[gym_id]); }
export async function updateRoutine(id:string, d:any){
  const fields:string[]=[]; const params:any[]=[];
  for (const k of ['gym_id','name','description','exercise','duration_weeks','difficulty','is_active']) {
    if (d[k] !== undefined) { fields.push(`${k}=?`); params.push(d[k]); }
  }
  if (d.sets_count !== undefined || d.sets !== undefined) { fields.push('sets_count=?'); params.push(d.sets_count ?? d.sets); }
  if (d.reps_count !== undefined || d.reps !== undefined) { fields.push('reps_count=?'); params.push(d.reps_count ?? d.reps); }
  if (d.target_weight_kg !== undefined || d.weight_kg !== undefined || d.weight !== undefined) { 
    const w = d.target_weight_kg ?? d.weight_kg ?? d.weight;
    fields.push('target_weight_kg=?'); params.push(w === '' ? null : w); 
  }
  if (!fields.length) throw new Error('Sin cambios');
  params.push(id);
  await AppDataSource.query(`UPDATE workout_routines SET ${fields.join(', ')} WHERE id=?`, params);
  const rows = await AppDataSource.query('SELECT * FROM workout_routines WHERE id=?',[id]);
  if (!rows.length) throw new Error('Rutina no encontrada');
  return rows[0];
}
export async function deleteRoutine(id:string){
  const rows = await AppDataSource.query('SELECT id FROM workout_routines WHERE id=?',[id]);
  if (!rows.length) throw new Error('Rutina no encontrada');
  await AppDataSource.query('DELETE FROM workout_routines WHERE id=?',[id]);
  return { id };
}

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
export async function listMyLogs(user_id:string, limit=30){
  return AppDataSource.query('SELECT * FROM workout_logs WHERE user_id=? ORDER BY created_at DESC LIMIT ?', [user_id, Number(limit)||30]);
}
export async function suggest(uid:string){ const rows=await AppDataSource.query('SELECT exercise, weight FROM workout_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 1',[uid]); if(!rows.length) return 'Registra tu primer ejercicio para recibir sugerencia.'; const {exercise,weight}=rows[0]; const next=(Number(weight)*1.05).toFixed(1); return `Proximo: incrementar carga 5% en ${exercise} a ${next} kg`; }
