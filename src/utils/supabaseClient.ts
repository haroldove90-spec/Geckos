import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Student, PaymentRecord, StudentCategory, PaymentType, ExtraPaymentCategory, PaymentMethod, PaymentStatus, Comunicado, ClubSettings } from '../types';
import { DEFAULT_NOTIFICATION_SOUND_URL } from './browserNotifications';

export const DEFAULT_SUPABASE_CONFIG = {
  projectName: 'geckos@appdesignsoftware.com',
  projectId: 'avchpdtkogejgnomkxua',
  url: 'https://avchpdtkogejgnomkxua.supabase.co',
  anonKey:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF2Y2hwZHRrb2dlamdub21reHVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5NTY2NTYsImV4cCI6MjEwNzUzMjY1Nn0.sGIiPEmI8k5mPIeqb96JFGJj6u4AuhVyhwtTW5HjAKk',
};

// Clean url if user passed rest/v1 or trailing slashes
const sanitizeSupabaseUrl = (url: string) => {
  if (!url) return '';
  let cleaned = url.trim().replace(/\/rest\/v1\/?$/, '');
  cleaned = cleaned.replace(/\/+$/, '');
  return cleaned;
};

const isValidSupabaseUrl = (url?: string): boolean => {
  if (!url) return false;
  const cleaned = sanitizeSupabaseUrl(url);
  return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(cleaned);
};

const resolveSupabaseCredentials = (
  url?: string,
  anonKey?: string
): { url: string; anonKey: string } => {
  let targetUrl = url;
  let targetKey = anonKey;

  if (!targetUrl || !targetKey) {
    try {
      const saved =
        typeof window !== 'undefined' ? localStorage.getItem('geckops_supabase_config') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidSupabaseUrl(parsed?.url) && typeof parsed?.anonKey === 'string' && parsed.anonKey.trim().length > 20) {
          targetUrl = parsed.url;
          targetKey = parsed.anonKey;
        }
      }
    } catch {
      // fallback to default credentials
    }
  }

  const cleanUrl = isValidSupabaseUrl(targetUrl)
    ? sanitizeSupabaseUrl(targetUrl!)
    : DEFAULT_SUPABASE_CONFIG.url;
  const cleanKey = (targetKey || DEFAULT_SUPABASE_CONFIG.anonKey).trim();

  return { url: cleanUrl, anonKey: cleanKey };
};

const isTransientNetworkError = (message?: string): boolean => {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch') ||
    lower.includes('load failed') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('fetch') ||
    lower.includes('abort') ||
    lower.includes('timeout') ||
    lower.includes('connection')
  );
};

const waitMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Singleton client instance
let supabaseInstance: SupabaseClient | null = null;

export const getSupabaseClient = (url?: string, anonKey?: string): SupabaseClient => {
  const { url: cleanUrl, anonKey: cleanKey } = resolveSupabaseCredentials(url, anonKey);

  if (!supabaseInstance) {
    supabaseInstance = createClient(cleanUrl, cleanKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return supabaseInstance;
};

export const reconfigureSupabaseClient = (url: string, anonKey: string): SupabaseClient => {
  const { url: targetUrl, anonKey: targetKey } = resolveSupabaseCredentials(url, anonKey);
  supabaseInstance = createClient(targetUrl, targetKey);
  return supabaseInstance;
};

// Mapper: Supabase row -> Student
export const mapRowToStudent = (row: any): Student => {
  return {
    id: row.id || `std-${Date.now()}`,
    fullName: row.full_name || row.fullName || '',
    birthDate: row.birth_date || row.birthDate || '',
    category: (row.category || 'Infantil') as StudentCategory,
    jerseyNumber: Number(row.jersey_number ?? row.jerseyNumber ?? 0),
    branch: (row.branch || 'Femenil') as 'Femenil' | 'Varonil',
    campus: row.campus || 'Tlalnepantla',
    whatsapp: row.whatsapp || '',
    allergies: row.allergies || 'Ninguna reportada',
    chronicCondition: row.chronic_condition || row.chronicCondition || 'Ninguna',
    emergencyPhone: row.emergency_phone || row.emergencyPhone || '',
    monthlyFee: Number(row.monthly_fee ?? row.monthlyFee ?? 750),
    dueDay: Number(row.due_day ?? row.dueDay ?? 5),
    tutorName: row.tutor_name || row.tutorName || '',
    tutorPhone: row.tutor_phone || row.tutorPhone || '',
    tutorEmail: row.tutor_email || row.tutorEmail || '',
    currentBalance: Number(row.current_balance ?? row.currentBalance ?? 0),
    status: (row.status || 'adeudo') as 'al_corriente' | 'adeudo' | 'en_revision',
    joinedDate: row.joined_date || row.joinedDate || new Date().toISOString().split('T')[0],
    registrationType: (row.registration_type || row.registrationType || 'minor') as 'adult' | 'minor',
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : row.isActive !== undefined ? Boolean(row.isActive) : true,
    photoUrl: row.photo_url || row.photoUrl || '',
    password: row.password || '',
    username: row.username || '',
    email: row.email || row.tutor_email || '',
    assignedCoachId: row.assigned_coach_id || row.assignedCoachId || '',
    assignedCoachName: row.assigned_coach_name || row.assignedCoachName || '',
  };
};

// Mapper: Student -> Supabase row
export const mapStudentToRow = (student: Student): any => {
  return {
    id: student.id,
    full_name: student.fullName,
    birth_date: student.birthDate || null,
    category: student.category,
    jersey_number: student.jerseyNumber,
    branch: student.branch,
    campus: student.campus,
    whatsapp: student.whatsapp,
    allergies: student.allergies || 'Ninguna reportada',
    chronic_condition: student.chronicCondition || 'Ninguna',
    emergency_phone: student.emergencyPhone || student.whatsapp,
    monthly_fee: student.monthlyFee,
    due_day: student.dueDay,
    tutor_name: student.tutorName,
    tutor_phone: student.tutorPhone,
    tutor_email: student.tutorEmail || student.email || '',
    current_balance: student.currentBalance,
    status: student.status,
    joined_date: student.joinedDate,
    registration_type: student.registrationType || 'minor',
    is_active: student.isActive !== false,
    photo_url: student.photoUrl || null,
    password: student.password || null,
    username: student.username || null,
    email: student.email || student.tutorEmail || null,
    assigned_coach_id: student.assignedCoachId || null,
    assigned_coach_name: student.assignedCoachName || null,
  };
};

// Mapper: Supabase row -> PaymentRecord
export const mapRowToPayment = (row: any): PaymentRecord => {
  return {
    id: row.id,
    studentId: row.student_id || row.studentId,
    studentName: row.student_name || row.studentName,
    coachId: row.coach_id || row.coachId || '',
    coachName: row.coach_name || row.coachName || '',
    paymentType: (row.payment_type || row.paymentType || 'mensualidad') as PaymentType,
    extraCategory: (row.extra_category || row.extraCategory) as ExtraPaymentCategory | undefined,
    eventName: row.event_name || row.eventName,
    concept: row.concept,
    amount: Number(row.amount),
    paymentDate: row.payment_date || row.paymentDate,
    reportedDate: row.reported_date || row.reportedDate,
    method: (row.method || 'Transferencia SPEI') as PaymentMethod,
    referenceNumber: row.reference_number || row.referenceNumber || '',
    receiptUrl: row.receipt_url || row.receiptUrl || '',
    status: (row.status || 'pendiente') as PaymentStatus,
    reviewedDate: row.reviewed_date || row.reviewedDate,
    reviewedBy: row.reviewed_by || row.reviewedBy,
    rejectionReason: row.rejection_reason || row.rejectionReason,
    receiptFolio: row.receipt_folio || row.receiptFolio,
    notes: row.notes,
    isPartial: row.is_partial ?? row.isPartial ?? false,
    expectedAmount: row.expected_amount != null ? Number(row.expected_amount) : row.expectedAmount,
    remainingBalance: row.remaining_balance != null ? Number(row.remaining_balance) : row.remainingBalance,
  };
};

export const PAYMENT_LIST_COLUMNS =
  'id, student_id, student_name, coach_id, coach_name, payment_type, extra_category, event_name, concept, amount, payment_date, reported_date, method, reference_number, status, reviewed_date, reviewed_by, rejection_reason, receipt_folio, notes, is_partial, expected_amount, remaining_balance';

export const mapPaymentToRow = (payment: PaymentRecord, includeReceipt = true): any => {
  const base: Record<string, any> = {
    id: payment.id,
    student_id: payment.studentId,
    student_name: payment.studentName,
    coach_id: payment.coachId || null,
    coach_name: payment.coachName || null,
    payment_type: payment.paymentType || 'mensualidad',
    extra_category: payment.extraCategory || null,
    event_name: payment.eventName || null,
    concept: payment.concept,
    amount: payment.amount,
    payment_date: payment.paymentDate,
    reported_date: payment.reportedDate,
    method: payment.method,
    reference_number: payment.referenceNumber,
    status: payment.status,
    reviewed_date: payment.reviewedDate || null,
    reviewed_by: payment.reviewedBy || null,
    rejection_reason: payment.rejectionReason || null,
    receipt_folio: payment.receiptFolio || null,
    notes: payment.notes || null,
    is_partial: Boolean(payment.isPartial),
    expected_amount: payment.expectedAmount ?? null,
    remaining_balance: payment.remainingBalance ?? null,
  };
  if (includeReceipt && payment.receiptUrl) {
    base.receipt_url = payment.receiptUrl;
  }
  return base;
};

// API Services
export const supabaseService = {
  // Check Connection
  async testConnection(): Promise<{ connected: boolean; message: string; missingTables?: string[] }> {
    try {
      const client = getSupabaseClient();
      const tablesToCheck = ['system_users', 'students', 'payments', 'sedes'];
      const missingTables: string[] = [];

      for (const t of tablesToCheck) {
        const { error } = await client.from(t).select('id').limit(1);
        if (error) {
          if (
            error.code === '42P01' ||
            error.code === 'PGRST205' ||
            error.message.includes('relation') ||
            error.message.includes('schema cache')
          ) {
            missingTables.push(t);
          } else {
            return {
              connected: false,
              message: `Error en tabla '${t}': ${error.message}`,
            };
          }
        }
      }

      if (missingTables.length > 0) {
        return {
          connected: true,
          message: `Conexión a Supabase establecida, pero faltan crear las siguientes tablas: [${missingTables.join(', ')}]. Abre el modal de Gestión de Datos, copia el script SQL y ejecútalo en el SQL Editor de Supabase.`,
          missingTables,
        };
      }

      return { connected: true, message: '¡Conexión exitosa! Todas las tablas en Supabase están creadas y operativas.' };
    } catch (err: any) {
      return { connected: false, message: err?.message || 'Error de red con Supabase.' };
    }
  },

  // Students: Fetch
  async fetchStudents(): Promise<{ students: Student[] | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('students')
        .select('*')
        .order('joined_date', { ascending: false });

      if (error) {
        return { students: null, error: error.message };
      }
      return { students: (data || []).map(mapRowToStudent) };
    } catch (err: any) {
      return { students: null, error: err.message };
    }
  },

  // Students: Upsert (Insert or Update)
  async upsertStudent(student: Student): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const row = mapStudentToRow(student);
      const { error } = await client.from('students').upsert(row, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase upsertStudent error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Students: Delete single (with cascading cleanup of payments, notifs, and user accounts)
  async deleteStudent(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      
      // 1. Eliminar pagos asociados primero para evitar violación de llave foránea
      await client.from('payments').delete().eq('student_id', id);

      // 2. Eliminar notificaciones dirigidas al alumno
      await client.from('system_notifications').delete().eq('student_id', id);

      // 3. Eliminar usuario asociado en system_users (si existe)
      await client.from('system_users').delete().eq('assigned_student_id', id);
      await client.from('system_users').delete().eq('id', `user-${id}`);

      // 4. Eliminar el registro del alumno
      const { error } = await client.from('students').delete().eq('id', id);
      if (error) {
        console.warn('Supabase deleteStudent error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Students: Bulk Delete (with cascading cleanup)
  async bulkDeleteStudents(ids: string[]): Promise<{ success: boolean; error?: string }> {
    if (ids.length === 0) return { success: true };
    try {
      const client = getSupabaseClient();

      // 1. Eliminar pagos de todos los alumnos seleccionados
      await client.from('payments').delete().in('student_id', ids);

      // 2. Eliminar notificaciones de todos los alumnos seleccionados
      await client.from('system_notifications').delete().in('student_id', ids);

      // 3. Eliminar usuarios asociados en system_users
      await client.from('system_users').delete().in('assigned_student_id', ids);
      const userIds = ids.map((id) => `user-${id}`);
      await client.from('system_users').delete().in('id', userIds);

      // 4. Eliminar los alumnos de students
      const { error } = await client.from('students').delete().in('id', ids);
      if (error) {
        console.warn('Supabase bulkDeleteStudents error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Students: Toggle Active/Inactive (también sincroniza system_users)
  async toggleStudentActive(id: string, isActive: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client
        .from('students')
        .update({ is_active: isActive })
        .eq('id', id);

      if (error) {
        console.warn('Supabase toggleStudentActive error:', error.message);
        return { success: false, error: error.message };
      }

      // Sincronizar estado activo/inactivo en la cuenta de acceso vinculada
      await client
        .from('system_users')
        .update({ is_active: isActive })
        .or(`assigned_student_id.eq.${id},id.eq.user-${id}`);

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Students: Bulk Toggle Active/Inactive (también sincroniza system_users)
  async bulkToggleStudentsActive(ids: string[], isActive: boolean): Promise<{ success: boolean; error?: string }> {
    if (ids.length === 0) return { success: true };
    try {
      const client = getSupabaseClient();
      const { error } = await client
        .from('students')
        .update({ is_active: isActive })
        .in('id', ids);

      if (error) {
        console.warn('Supabase bulkToggleStudentsActive error:', error.message);
        return { success: false, error: error.message };
      }

      const userIds = ids.map((id) => `user-${id}`);
      await client.from('system_users').update({ is_active: isActive }).in('assigned_student_id', ids);
      await client.from('system_users').update({ is_active: isActive }).in('id', userIds);

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Sincronizar datos de un alumno hacia su cuenta vinculada en system_users (crear o actualizar)
  async syncStudentSystemUser(student: Student): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const isMinor = student.registrationType === 'minor';
      const role = isMinor ? 'parent' : 'player';
      const displayName = isMinor ? (student.tutorName || student.fullName) : student.fullName;
      const username =
        student.username?.trim().toLowerCase() ||
        student.whatsapp?.trim() ||
        student.tutorPhone?.trim() ||
        student.id;
      const phone = student.whatsapp || student.tutorPhone || '';
      const email = student.email || student.tutorEmail || '';

      // Buscar usuario existente vinculado por assigned_student_id o id convencional
      const { data: existingByStudent } = await client
        .from('system_users')
        .select('id, username, password')
        .or(`assigned_student_id.eq.${student.id},id.eq.user-${student.id}`)
        .limit(1)
        .maybeSingle();

      if (existingByStudent) {
        const updatePayload: Record<string, any> = {
          name: displayName,
          phone,
          email,
          campus: student.campus || 'Tlalnepantla',
          is_active: student.isActive !== false,
          assigned_student_id: student.id,
        };
        if (student.photoUrl) {
          updatePayload.avatar_url = student.photoUrl;
        }
        if (student.password && student.password.trim()) {
          updatePayload.password = student.password.trim();
        }
        const { error } = await client
          .from('system_users')
          .update(updatePayload)
          .eq('id', existingByStudent.id);
        if (error) return { success: false, error: error.message };
        return { success: true };
      }

      // Evitar colisión de username si ya pertenece a otro usuario (por ej. cuenta compartida de papá con hermanos)
      const { data: existingByUsername } = await client
        .from('system_users')
        .select('id')
        .eq('username', username)
        .maybeSingle();

      if (existingByUsername) {
        // Ya existe cuenta para este username (ej. padre con múltiples hijos): actualizar metadatos no destructivos
        return { success: true };
      }

      const insertPayload: Record<string, any> = {
        id: `user-${student.id}`,
        name: displayName,
        username,
        password: student.password?.trim() || (phone.replace(/\D/g, '').slice(-10) || 'geckos2026'),
        phone,
        email,
        role,
        campus: student.campus || 'Tlalnepantla',
        assigned_student_id: student.id,
        is_active: student.isActive !== false,
        avatar_url: student.photoUrl || null,
      };
      const { error } = await client.from('system_users').upsert(insertPayload, { onConflict: 'id' });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Error sincronizando usuario' };
    }
  },

  // Payments: Fetch ligero para Admin/Coach (sin receipt_url Base64 pesado) o completo por alumno
  async fetchPayments(
    studentId?: string,
    options?: { includeReceipts?: boolean }
  ): Promise<{ payments: PaymentRecord[] | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const shouldIncludeReceipts =
        options?.includeReceipts !== undefined ? options.includeReceipts : Boolean(studentId && studentId.trim());
      const selectCols = shouldIncludeReceipts ? '*' : PAYMENT_LIST_COLUMNS;

      let query = client
        .from('payments')
        .select(selectCols)
        .order('reported_date', { ascending: false });

      if (studentId && studentId.trim()) {
        query = query.eq('student_id', studentId.trim());
      }

      const { data, error } = await query;

      if (error) {
        return { payments: null, error: error.message };
      }
      return { payments: (data || []).map(mapRowToPayment) };
    } catch (err: any) {
      return { payments: null, error: err.message };
    }
  },

  // Payments: Carga bajo demanda de la imagen/PDF del comprobante (ahorra >6 MB por sondeo)
  async fetchPaymentReceipt(paymentId: string): Promise<{ receiptUrl: string | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('payments')
        .select('receipt_url')
        .eq('id', paymentId)
        .maybeSingle();

      if (error) {
        return { receiptUrl: null, error: error.message };
      }
      return { receiptUrl: data?.receipt_url || null };
    } catch (err: any) {
      return { receiptUrl: null, error: err?.message || 'Error al cargar comprobante' };
    }
  },

  // Payments: Upsert con reintento automático, preservación de receipt_url y conexión REST limpia
  async upsertPayment(payment: PaymentRecord): Promise<{ success: boolean; error?: string }> {
    const hasReceipt = Boolean(payment.receiptUrl && payment.receiptUrl.trim().length > 0);
    const row = mapPaymentToRow(payment, hasReceipt);
    const primaryCreds = resolveSupabaseCredentials();

    // Si es una actualización de metadatos (aprobar/rechazar/editar) sin receipt_url cargado en memoria,
    // usamos UPDATE para garantizar que el comprobante guardado en BD nunca se borre.
    if (!hasReceipt) {
      try {
        const client = getSupabaseClient();
        const { id: _id, ...updateFields } = row;
        const { error } = await client.from('payments').update(updateFields).eq('id', payment.id);
        if (!error) return { success: true };
        if (!isTransientNetworkError(error.message)) {
          console.warn('Supabase updatePayment metadata error:', error.message);
          return { success: false, error: error.message };
        }
      } catch {
        // continuar a reintento REST
      }
    }

    const tryDirectRestUpsert = async (
      creds: { url: string; anonKey: string },
      timeoutMs: number
    ): Promise<{ success: boolean; error?: string }> => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetch(`${creds.url}/rest/v1/payments?on_conflict=id`, {
          method: 'POST',
          cache: 'no-store',
          credentials: 'omit',
          mode: 'cors',
          signal: controller?.signal,
          headers: {
            'Content-Type': 'application/json',
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(row),
        });

        if (!res.ok) {
          let errMsg = `Error del servidor (${res.status})`;
          try {
            const parsed = await res.json();
            if (parsed?.message) errMsg = parsed.message;
          } catch {
            // ignore non-JSON body
          }
          return { success: false, error: errMsg };
        }

        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to fetch' };
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    let lastError = '';

    // Intento 1: Cliente Supabase estándar
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('payments').upsert(row, { onConflict: 'id' });
      if (!error) return { success: true };
      lastError = error.message || 'Error al guardar pago';
      if (!isTransientNetworkError(lastError)) {
        console.warn('Supabase upsertPayment error:', lastError);
        return { success: false, error: lastError };
      }
    } catch (err: any) {
      lastError = err?.message || 'Failed to fetch';
    }

    // Intentos 2 y 3: Reintento con espera progresiva y petición REST fresca (sin socket HTTP/2 colgado)
    const retryDelays = [700, 1600];
    for (let i = 0; i < retryDelays.length; i++) {
      await waitMs(retryDelays[i]);
      const directRes = await tryDirectRestUpsert(primaryCreds, 25000);
      if (directRes.success) return { success: true };
      lastError = directRes.error || lastError;

      // Si había una configuración personalizada en localStorage que falló, probar con credenciales oficiales
      if (
        isTransientNetworkError(lastError) &&
        primaryCreds.url !== DEFAULT_SUPABASE_CONFIG.url
      ) {
        const defaultRes = await tryDirectRestUpsert(
          { url: DEFAULT_SUPABASE_CONFIG.url, anonKey: DEFAULT_SUPABASE_CONFIG.anonKey },
          25000
        );
        if (defaultRes.success) return { success: true };
      }

      if (!isTransientNetworkError(lastError)) {
        return { success: false, error: lastError };
      }
    }

    // Mensaje claro en español en lugar de "TypeError: Failed to fetch"
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const friendlyError = isOffline
      ? 'Tu dispositivo parece estar sin conexión a internet. Conéctate a WiFi o datos móviles e intenta enviar nuevamente.'
      : 'La conexión a internet se interrumpió al enviar el comprobante. Espera un par de segundos, verifica tu señal y vuelve a tocar el botón de envío.';

    console.warn('Supabase upsertPayment failed after retries:', lastError);
    return { success: false, error: friendlyError };
  },

  // Payments: Delete single
  async deletePayment(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('payments').delete().eq('id', id);
      if (error) {
        console.warn('Supabase deletePayment error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Payments: Bulk Delete (duplicates cleanup)
  async bulkDeletePayments(ids: string[]): Promise<{ success: boolean; error?: string }> {
    if (ids.length === 0) return { success: true };
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('payments').delete().in('id', ids);
      if (error) {
        console.warn('Supabase bulkDeletePayments error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Billing Cycles: Fetch
  async fetchBillingCycles(): Promise<{ cycles: any[] | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('billing_cycles')
        .select('*')
        .order('due_date', { ascending: false });

      if (error) {
        return { cycles: null, error: error.message };
      }

      const mapped = (data || []).map((row: any) => ({
        id: row.id,
        title: row.title,
        period: row.period,
        dueDate: row.due_date || row.dueDate,
        defaultFee: Number(row.default_fee ?? row.defaultFee ?? 800),
        totalExpected: Number(row.total_expected ?? row.totalExpected ?? 0),
        totalCollected: Number(row.total_collected ?? row.totalCollected ?? 0),
        totalPending: Number(row.total_pending ?? row.totalPending ?? 0),
        createdAt: row.created_at ? String(row.created_at).split('T')[0] : '',
      }));
      return { cycles: mapped };
    } catch (err: any) {
      return { cycles: null, error: err.message };
    }
  },

  // Billing Cycles: Upsert
  async upsertBillingCycle(cycle: any): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const row = {
        id: cycle.id,
        title: cycle.title,
        period: cycle.period,
        due_date: cycle.dueDate,
        default_fee: cycle.defaultFee,
        total_expected: cycle.totalExpected,
        total_collected: cycle.totalCollected,
        total_pending: cycle.totalPending,
        created_at: cycle.createdAt,
      };
      const { error } = await client.from('billing_cycles').upsert(row, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase upsertBillingCycle error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Billing Cycles: Delete
  async deleteBillingCycle(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('billing_cycles').delete().eq('id', id);
      if (error) {
        console.warn('Supabase deleteBillingCycle error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Notifications: Fetch
  async fetchNotifications(): Promise<{ notifications: any[] | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('system_notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        return { notifications: null, error: error.message };
      }

      const mapped = (data || []).map((row: any) => ({
        id: row.id,
        targetRole: row.target_role || row.targetRole || 'all',
        studentId: row.student_id || row.studentId || undefined,
        coachId: row.coach_id || row.coachId || undefined,
        title: row.title,
        message: row.message,
        date: row.date,
        type: row.type || 'reminder',
        read: Boolean(row.read),
      }));
      return { notifications: mapped };
    } catch (err: any) {
      return { notifications: null, error: err.message };
    }
  },

  // Notifications: Upsert
  async upsertNotification(notif: any): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const row = {
        id: notif.id,
        target_role: notif.targetRole,
        student_id: notif.studentId || null,
        coach_id: notif.coachId || null,
        title: notif.title,
        message: notif.message,
        date: notif.date,
        type: notif.type,
        read: Boolean(notif.read),
      };
      const { error } = await client.from('system_notifications').upsert(row, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase upsertNotification error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Notifications: Delete single
  async deleteNotification(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('system_notifications').delete().eq('id', id);
      if (error) {
        console.warn('Supabase deleteNotification error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Notifications: Delete multiple by IDs
  async deleteNotificationsByIds(ids: string[]): Promise<{ success: boolean; error?: string }> {
    if (ids.length === 0) return { success: true };
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('system_notifications').delete().in('id', ids);
      if (error) {
        console.warn('Supabase deleteNotificationsByIds error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Notifications: Clear all
  async clearAllNotifications(): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('system_notifications').delete().not('id', 'is', null);
      if (error) {
        console.warn('Supabase clearAllNotifications error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Sedes: Fetch
  async fetchSedes(): Promise<{ sedes: string[] | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('sedes')
        .select('name')
        .eq('is_active', true);

      if (error) {
        return { sedes: null, error: error.message };
      }
      return { sedes: (data || []).map((d: any) => d.name) };
    } catch (err: any) {
      return { sedes: null, error: err.message };
    }
  },

  // Sedes: Insert
  async addSede(name: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client
        .from('sedes')
        .upsert({ name, is_active: true }, { onConflict: 'name' });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Sedes: Rename (with cascade update on students and system_users)
  async renameSede(oldName: string, newName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const cleanOld = oldName.trim();
      const cleanNew = newName.trim();
      if (!cleanNew) return { success: false, error: 'El nombre de la sede no puede estar vacío.' };

      // 1. Verificar si ya existe una sede con el nuevo nombre para evitar conflicto de UNIQUE
      const { data: existingTarget } = await client
        .from('sedes')
        .select('id, is_active')
        .eq('name', cleanNew)
        .maybeSingle();

      const { data: existingOld } = await client
        .from('sedes')
        .select('id')
        .eq('name', cleanOld)
        .maybeSingle();

      if (existingTarget && existingOld && existingTarget.id !== existingOld.id) {
        // Reactivar destino y eliminar la anterior para consolidar
        await client.from('sedes').update({ is_active: true }).eq('id', existingTarget.id);
        await client.from('sedes').delete().eq('id', existingOld.id);
      } else if (existingOld) {
        const { error: updErr } = await client
          .from('sedes')
          .update({ name: cleanNew, is_active: true })
          .eq('id', existingOld.id);
        if (updErr) {
          return { success: false, error: updErr.message };
        }
      } else {
        const { error: insErr } = await client
          .from('sedes')
          .upsert({ name: cleanNew, is_active: true }, { onConflict: 'name' });
        if (insErr) {
          return { success: false, error: insErr.message };
        }
      }

      // 2. Actualizar en cascada todos los alumnos que pertenecían a esa sede
      await client.from('students').update({ campus: cleanNew }).eq('campus', cleanOld);

      // 3. Actualizar en cascada los usuarios/coaches asociados a esa sede
      await client.from('system_users').update({ campus: cleanNew }).eq('campus', cleanOld);

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Sedes: Delete
  async deleteSede(name: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client.from('sedes').delete().eq('name', name);
      if (error) {
        console.warn('Supabase deleteSede error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Comunicados: Fetch
  async fetchComunicados(): Promise<{ comunicados: Comunicado[] | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('comunicados')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        return { comunicados: null, error: error.message };
      }

      const mapped: Comunicado[] = (data || []).map((row: any) => ({
        id: row.id,
        title: row.title || '',
        content: row.content || '',
        date: row.date || '',
        targetType: row.target_type || 'all',
        targetId: row.target_id || undefined,
        targetName: row.target_name || undefined,
        pdfUrl: row.pdf_url || undefined,
        pdfName: row.pdf_name || undefined,
        pdfSize: row.pdf_size || undefined,
        authorName: row.author_name || 'Head Coach',
        createdAt: row.created_at || undefined,
      }));

      return { comunicados: mapped };
    } catch (err: any) {
      return { comunicados: null, error: err.message };
    }
  },

  // Comunicados: Upsert
  async upsertComunicado(com: Comunicado): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const row = {
        id: com.id,
        title: com.title,
        content: com.content,
        date: com.date,
        target_type: com.targetType,
        target_id: com.targetId || null,
        target_name: com.targetName || null,
        pdf_url: com.pdfUrl || null,
        pdf_name: com.pdfName || null,
        pdf_size: com.pdfSize || null,
        author_name: com.authorName || 'Head Coach',
      };

      const { error } = await client
        .from('comunicados')
        .upsert(row, { onConflict: 'id' });

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Comunicados: Delete
  async deleteComunicado(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { error } = await client
        .from('comunicados')
        .delete()
        .eq('id', id);

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Comunicados: Bulk Delete
  async bulkDeleteComunicados(ids: string[]): Promise<{ success: boolean; error?: string }> {
    if (ids.length === 0) return { success: true };
    try {
      const client = getSupabaseClient();
      const { error } = await client
        .from('comunicados')
        .delete()
        .in('id', ids);

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Club Settings (Redes Sociales + Detalles de Sedes y Horarios)
  async fetchClubSettings(): Promise<{ settings: ClubSettings | null; error?: string }> {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('club_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      if (error) {
        return { settings: null, error: error.message };
      }
      if (!data) {
        return { settings: null };
      }

      const socials = Array.isArray(data.socials_json) ? data.socials_json : [];
      const sedeDetails = Array.isArray(data.sede_details_json) ? data.sede_details_json : [];

      return {
        settings: {
          socials,
          venueTitle: data.venue_title || 'Sedes de Entrenamiento & Horarios Oficiales',
          sedeDetails,
          notificationSoundUrl: data.notification_sound_url || DEFAULT_NOTIFICATION_SOUND_URL,
          updatedAt: data.updated_at || undefined,
        },
      };
    } catch (err: any) {
      return { settings: null, error: err.message };
    }
  },

  async upsertClubSettings(settings: ClubSettings): Promise<{ success: boolean; error?: string }> {
    try {
      const client = getSupabaseClient();
      const rowWithSound: Record<string, any> = {
        id: 'default',
        socials_json: settings.socials,
        venue_title: settings.venueTitle || 'Sedes de Entrenamiento & Horarios Oficiales',
        sede_details_json: settings.sedeDetails,
        notification_sound_url: settings.notificationSoundUrl || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await client
        .from('club_settings')
        .upsert(rowWithSound, { onConflict: 'id' });

      if (error) {
        // Fallback si la columna notification_sound_url aún no se ha agregado por SQL
        if (error.message && error.message.includes('notification_sound_url')) {
          const { notification_sound_url: _omit, ...fallbackRow } = rowWithSound;
          const retry = await client
            .from('club_settings')
            .upsert(fallbackRow, { onConflict: 'id' });
          if (!retry.error) {
            return { success: true };
          }
          return { success: false, error: retry.error.message };
        }
        console.warn('Supabase upsertClubSettings error:', error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  // Realtime subscription for live payments & notifications updates
  subscribeToLiveUpdates(onChange: () => void): () => void {
    try {
      const client = getSupabaseClient();
      const channel = client
        .channel(`geckos-live-${Date.now()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'payments' },
          () => onChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'system_notifications' },
          () => onChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'club_settings' },
          () => onChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'comunicados' },
          () => onChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'billing_cycles' },
          () => onChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'students' },
          () => onChange()
        )
        .subscribe();

      return () => {
        try {
          client.removeChannel(channel);
        } catch {
          // ignore cleanup error
        }
      };
    } catch {
      return () => {};
    }
  },

  // Wipe All Records in Supabase (comprehensive cascading deletion)
  async wipeAllTables(): Promise<{ success: boolean; message: string }> {
    try {
      const client = getSupabaseClient();

      // 1. Eliminar pagos (payments)
      try {
        const { data: pRows } = await client.from('payments').select('id');
        if (pRows && pRows.length > 0) {
          await client.from('payments').delete().in('id', pRows.map((p) => p.id));
        } else {
          await client.from('payments').delete().not('id', 'is', null);
        }
      } catch (e) {
        console.warn('Aviso borrando payments:', e);
      }

      // 2. Eliminar avisos (system_notifications)
      try {
        const { data: nRows } = await client.from('system_notifications').select('id');
        if (nRows && nRows.length > 0) {
          await client.from('system_notifications').delete().in('id', nRows.map((n) => n.id));
        } else {
          await client.from('system_notifications').delete().not('id', 'is', null);
        }
      } catch (e) {
        console.warn('Aviso borrando notifications:', e);
      }

      // 3. Eliminar ciclos de cobro (billing_cycles)
      try {
        const { data: cRows } = await client.from('billing_cycles').select('id');
        if (cRows && cRows.length > 0) {
          await client.from('billing_cycles').delete().in('id', cRows.map((c) => c.id));
        } else {
          await client.from('billing_cycles').delete().not('id', 'is', null);
        }
      } catch (e) {
        console.warn('Aviso borrando billing_cycles:', e);
      }

      // 4. Eliminar comunicados (comunicados)
      try {
        const { data: mRows } = await client.from('comunicados').select('id');
        if (mRows && mRows.length > 0) {
          await client.from('comunicados').delete().in('id', mRows.map((m) => m.id));
        } else {
          await client.from('comunicados').delete().not('id', 'is', null);
        }
      } catch (e) {
        console.warn('Aviso borrando comunicados:', e);
      }

      // 5. Eliminar cuentas de alumnos y tutores de system_users (dejando administradores y entrenadores)
      try {
        await client.from('system_users').delete().in('role', ['player', 'parent']);
      } catch (e) {
        console.warn('Aviso borrando usuarios de prueba:', e);
      }

      // 6. Eliminar todos los alumnos (students)
      let studentsDeleteError: string | null = null;
      try {
        const { data: sRows } = await client.from('students').select('id');
        if (sRows && sRows.length > 0) {
          const sIds = sRows.map((s) => s.id);
          // Limpiar usuarios referenciados
          await client.from('system_users').delete().in('assigned_student_id', sIds);
          const { error } = await client.from('students').delete().in('id', sIds);
          if (error) studentsDeleteError = error.message;
        } else {
          const { error } = await client.from('students').delete().not('id', 'is', null);
          if (error) studentsDeleteError = error.message;
        }
      } catch (e: any) {
        studentsDeleteError = e.message;
      }

      if (studentsDeleteError) {
        return {
          success: false,
          message: `Error al vaciar alumnos en Supabase: ${studentsDeleteError}`,
        };
      }

      return {
        success: true,
        message: '¡Todas las tablas en Supabase y el sistema fueron vaciadas exitosamente a 0!',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Error al vaciar Supabase: ${err.message}`,
      };
    }
  },
};
