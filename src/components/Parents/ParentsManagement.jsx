/* src/components/Parents/ParentsManagement.jsx */
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Users, UserPlus, Link2, Edit3 } from 'lucide-react';
import { UI } from '@/theme/styles';

import ParentModal from './ParentModal';
import ParentStudentLink from './ParentStudentLink';

export default function ParentsManagement({ academyId, students = [], isRtl = true }) {
  const [activeTab, setActiveTab] = useState('list');
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [parentToEdit, setParentToEdit] = useState(null);

  const fetchParents = useCallback(async () => {
    try {
      setLoading(true);
      let query = supabase.from('parents').select('*').order('created_at', { ascending: false });
      if (academyId) query = query.eq('academy_id', academyId);

      const { data, error } = await query;
      if (error) throw error;
      if (data) setParents(data);
    } catch (err) {
      console.error('خطأ في جلب الأولياء:', err.message);
    } finally {
      setLoading(false);
    }
  }, [academyId]);

  useEffect(() => {
    fetchParents();
  }, [fetchParents]);

  const handleOpenAdd = () => {
    setParentToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (parent) => {
    setParentToEdit(parent);
    setIsModalOpen(true);
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full max-w-7xl mx-auto p-3 sm:p-4 text-semantic-textPrimary font-['Cairo',system-ui,sans-serif] text-start space-y-4 sm:space-y-5"
    >
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-semantic-actionPrimary m-0 leading-snug">
              شؤون أولياء الأمور
            </h2>
            <p className="text-xs sm:text-sm text-semantic-textSecondary m-0 leading-relaxed">
              إدارة بيانات الأولياء وربطهم بالطلاب المحفظين
            </p>
          </div>

          <div className="w-11 h-11 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard flex items-center justify-center text-semantic-actionPrimary shrink-0">
            <Users size={20} />
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className={`${UI.btnPrimary} w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer`}
        >
          <UserPlus size={16} />
          <span>إضافة ولي أمر</span>
        </button>
      </div>

      <div className="flex gap-2 p-1 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard">
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'list'
              ? 'bg-semantic-surfaceCard text-semantic-actionPrimary shadow-sm'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          <Users size={15} />
          <span>قائمة الأولياء</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('link')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'link'
              ? 'bg-semantic-surfaceCard text-semantic-actionPrimary shadow-sm'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          <Link2 size={15} />
          <span>ربط الأبناء</span>
        </button>
      </div>

      {activeTab === 'list' ? (
        <div className="bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs sm:text-sm">
              <thead>
                <tr className="bg-semantic-surfaceInput text-semantic-textSecondary border-b border-semantic-borderCard">
                  <th className="p-3 font-bold text-start">الاسم</th>
                  <th className="p-3 font-bold text-start">رقم الهاتف</th>
                  <th className="p-3 font-bold text-start">البريد الإلكتروني</th>
                  <th className="p-3 font-bold text-center">إجراء</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4" className="p-5 text-center text-semantic-textSecondary">
                      ⏳ جاري التحميل...
                    </td>
                  </tr>
                ) : parents.length > 0 ? (
                  parents.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b border-semantic-borderCard/60 hover:bg-semantic-surfaceInput/40 transition"
                    >
                      <td className="p-3 font-semibold text-semantic-textPrimary">{p.name}</td>
                      <td className="p-3 text-semantic-textSecondary" dir="ltr">
                        {p.phone}
                      </td>
                      <td className="p-3 text-semantic-textSecondary">
                        {p.email || 'غير مدخل'}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(p)}
                          className="bg-semantic-surfaceInput border border-semantic-borderCard text-semantic-actionPrimary p-1.5 rounded-lg cursor-pointer hover:bg-semantic-surfaceInput/80 transition"
                          title="تعديل"
                        >
                          <Edit3 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-5 text-center text-semantic-textSecondary">
                      لا يوجد أولياء أمور مسجلين
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <ParentStudentLink academyId={academyId} students={students} isRtl={isRtl} />
      )}

      <ParentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        parentToEdit={parentToEdit}
        academyId={academyId}
        onSaved={fetchParents}
        isRtl={isRtl}
      />
    </div>
  );
}
