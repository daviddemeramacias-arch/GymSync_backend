import { AppDataSource } from '@config/database.config';
import { AppError } from '@shared/utils/app-error';

export async function createBankAccount(data:any){ await AppDataSource.query('INSERT INTO bank_accounts (gym_id,bank_name,account_type,account_number,account_holder,id_number,qr_image_url,is_active) VALUES (?,?,?,?,?,?,?,?)',[data.gym_id,data.bank_name,data.account_type||'SAVINGS',data.account_number,data.account_holder,data.id_number||null,data.qr_image_url||null,data.is_active!==false]); const rows=await AppDataSource.query('SELECT * FROM bank_accounts WHERE gym_id=? AND account_number=? ORDER BY created_at DESC LIMIT 1',[data.gym_id,data.account_number]); return rows[0]; }
export async function listBankAccounts(gym_id:string){ return AppDataSource.query('SELECT * FROM bank_accounts WHERE gym_id=? AND is_active=true ORDER BY created_at DESC',[gym_id]); }
export async function listBankAccountsAdmin(gym_id:string){ return AppDataSource.query('SELECT * FROM bank_accounts WHERE gym_id=? ORDER BY created_at DESC',[gym_id]); }
export async function updateBankAccount(id:string, data:any){
  const fields:string[]=[]; const params:any[]=[];
  for (const k of ['bank_name','account_type','account_number','account_holder','id_number','qr_image_url','is_active']) {
    if (data[k] !== undefined) { fields.push(`${k}=?`); params.push(data[k]); }
  }
  if (!fields.length) throw new AppError('Sin cambios', 400);
  params.push(id);
  await AppDataSource.query(`UPDATE bank_accounts SET ${fields.join(', ')} WHERE id=?`, params);
  const rows = await AppDataSource.query('SELECT * FROM bank_accounts WHERE id=?',[id]);
  if (!rows.length) throw new AppError('Cuenta no encontrada', 404);
  return rows[0];
}
export async function deleteBankAccount(id:string){
  const rows = await AppDataSource.query('SELECT id FROM bank_accounts WHERE id=?',[id]);
  if (!rows.length) throw new AppError('Cuenta no encontrada', 404);
  await AppDataSource.query('DELETE FROM bank_accounts WHERE id=?',[id]);
  return { id };
}
export async function createPayment(data:any){ await AppDataSource.query('INSERT INTO payments (user_id,gym_id,membership_id,plan_id,amount,method,status,receipt_url,bank_reference,bank_account_id,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)',[data.user_id,data.gym_id,data.membership_id||null,data.plan_id||null,data.amount,data.method||'TRANSFER',data.status||'PENDING',data.receipt_url||null,data.bank_reference||null,data.bank_account_id||null,data.notes||null]); const rows=await AppDataSource.query('SELECT * FROM payments WHERE user_id=? AND gym_id=? ORDER BY created_at DESC LIMIT 1',[data.user_id,data.gym_id]); return rows[0]; }
export async function listPendingPayments(gym_id:string){
  return AppDataSource.query(
    `SELECT p.*, 
            u.first_name, u.last_name, u.phone as user_phone,
            b.bank_name, b.account_number,
            pl.name as plan_name
     FROM payments p
     LEFT JOIN users u ON u.id = p.user_id
     LEFT JOIN bank_accounts b ON b.id = p.bank_account_id
     LEFT JOIN plans pl ON pl.id = p.plan_id
     WHERE p.gym_id=? AND p.status=?
     ORDER BY p.created_at DESC`,
    [gym_id,'PENDING']
  );
}
export async function listMyPayments(user_id:string, gym_id:string){
  return AppDataSource.query(
    `SELECT p.*, b.bank_name, b.account_number, b.account_holder, pl.name as plan_name
     FROM payments p
     LEFT JOIN bank_accounts b ON b.id=p.bank_account_id
     LEFT JOIN plans pl ON pl.id=p.plan_id
     WHERE p.user_id=? AND p.gym_id=?
     ORDER BY p.created_at DESC LIMIT 50`,
    [user_id, gym_id]
  );
}
export async function approvePayment(id:string, by:string, auto=false){ await AppDataSource.query('UPDATE payments SET status=?, approved_by=?, approved_at=NOW(), auto_validated=? WHERE id=?',['APPROVED',by,auto?1:0,id]); const rows=await AppDataSource.query('SELECT * FROM payments WHERE id=?',[id]); if(!rows.length) throw new AppError('Pago no encontrado',404); return rows[0]; }
export async function rejectPayment(id:string, reason:string|null=null){ await AppDataSource.query('UPDATE payments SET status=?, rejected_reason=? WHERE id=?',['REJECTED',reason,id]); const rows=await AppDataSource.query('SELECT * FROM payments WHERE id=?',[id]); if(!rows.length) throw new AppError('Pago no encontrado',404); return rows[0]; }
