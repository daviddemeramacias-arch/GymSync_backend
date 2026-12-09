import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-cuentas-bancarias',
  standalone: true,
  imports: [FormsModule, NgIf],
  templateUrl: './cuentas.html',
  styleUrl: './cuentas.scss',
})
export class CuentasBancarias implements OnInit {
  msg = '';
  isError = false;
  saving = false;
  editingId: string | null = null;

  form: any = {
    gym_id: '',
    bank_name: '',
    account_type: 'SAVINGS',
    account_number: '',
    account_holder: '',
    id_number: '',
    is_active: true,
  };

  constructor(private api: ApiService, private auth: AuthService, private cdr: ChangeDetectorRef) {
    this.form.gym_id = this.auth.user()?.gym_id || '';
  }

  ngOnInit() {
    const st: any = history.state;
    if (st && st.editAccount) {
      this.edit(st.editAccount);
    }
  }

  emptyForm() {
    return {
      gym_id: this.auth.user()?.gym_id || '',
      bank_name: '',
      account_type: 'SAVINGS',
      account_number: '',
      account_holder: '',
      id_number: '',
      is_active: true,
    };
  }

  newAccount() {
    this.editingId = null;
    this.form = this.emptyForm();
    this.msg = '';
    this.isError = false;
    this.cdr.detectChanges();
  }

  edit(a: any) {
    this.editingId = a.id;
    this.form = {
      gym_id: a.gym_id || this.auth.user()?.gym_id || '',
      bank_name: a.bank_name || '',
      account_type: a.account_type || 'SAVINGS',
      account_number: a.account_number || '',
      account_holder: a.account_holder || '',
      id_number: a.id_number || '',
      is_active: !!a.is_active,
    };
    this.msg = '';
    this.isError = false;
    this.cdr.detectChanges();
  }

  async save() {
    if (!this.form.bank_name || !this.form.account_number || !this.form.account_holder) {
      this.msg = 'Completa banco, número de cuenta y titular.';
      this.isError = true;
      return;
    }
    this.saving = true;
    try {
      if (this.editingId) {
        await firstValueFrom(this.api.updateBankAccount(this.editingId, this.form));
        this.msg = 'Cuenta actualizada.';
      } else {
        await firstValueFrom(this.api.createBankAccount(this.form));
        this.msg = 'Cuenta creada.';
      }
      this.isError = false;
      this.editingId = null;
      this.form = this.emptyForm();
    } catch (e: any) {
      this.msg = errorMessage(e);
      this.isError = true;
    } finally {
      this.saving = false;
      this.cdr.detectChanges();
    }
  }
}
