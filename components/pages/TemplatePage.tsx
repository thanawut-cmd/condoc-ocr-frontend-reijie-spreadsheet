

import React, { useState, useEffect, useRef } from 'react';
import { EditIcon } from '../icons/EditIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { PlusIcon } from '../icons/PlusIcon';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { CloseIcon } from '../icons/CloseIcon';

// Data Structures
interface Field {
  id: string;
  name: string;
  type: 'Text' | 'Number' | 'Date';
  required: boolean;
}

interface Template {
  id: string;
  name: string;
  fields: Field[];
}

// Confirmation Modal Component
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
}
const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="relative bg-white p-6 rounded-2xl shadow-lg w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><CloseIcon /></button>
        </div>
        <p className="text-base text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">ยกเลิก</button>
          <button onClick={onConfirm} className="bg-red-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-700 text-base">ลบ</button>
        </div>
      </div>
    </div>
  );
};

const mockTemplates: Template[] = [
  {
    id: 'tpl_main_1',
    name: 'ใบเสนอราคา',
    fields: [
      { id: 'f1', name: 'ชื่องาน/สินค้า', type: 'Text', required: true },
      { id: 'f2', name: 'รายละเอียด', type: 'Text', required: false },
      { id: 'f3', name: 'จำนวน', type: 'Number', required: true },
      { id: 'f4', name: 'หน่วย', type: 'Text', required: true },
      { id: 'f5', name: 'ราคาต่อหน่วย', type: 'Number', required: true },
      { id: 'f6', name: 'ผู้ขาย', type: 'Text', required: false },
      { id: 'f7', name: 'วันที่เสนอราคา', type: 'Date', required: true },
    ]
  }
];

const LOCAL_STORAGE_KEY = 'ocrTemplates';

const TemplatePage: React.FC = () => {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [view, setView] = useState<'list' | 'editor'>('list');
    const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Template | null>(null);
    const [inlineEditingTemplate, setInlineEditingTemplate] = useState<{ id: string, tempName: string } | null>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);

    // Load templates from local storage on initial render
    useEffect(() => {
        try {
            const savedTemplates = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (savedTemplates) {
                setTemplates(JSON.parse(savedTemplates));
            } else {
                setTemplates(mockTemplates);
            }
        } catch (error) {
            console.error("Failed to load templates from localStorage", error);
            setTemplates(mockTemplates);
        }
    }, []);

    // Save templates to local storage whenever they change
    useEffect(() => {
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(templates));
        } catch (error) {
            console.error("Failed to save templates to localStorage", error);
        }
    }, [templates]);

    useEffect(() => {
        if (inlineEditingTemplate && nameInputRef.current) {
            nameInputRef.current.focus();
            nameInputRef.current.select();
        }
    }, [inlineEditingTemplate]);

    const handleCreateNew = () => {
        setEditingTemplate({
            id: `tpl_${Date.now()}`,
            name: '',
            fields: [{ id: `f_${Date.now()}`, name: '', type: 'Text', required: true }]
        });
        setView('editor');
    };

    const handleOpenEditor = (template: Template) => {
        if(inlineEditingTemplate?.id === template.id) return;
        setEditingTemplate(JSON.parse(JSON.stringify(template))); // Deep copy to avoid direct mutation
        setView('editor');
    };

    const handleStartRename = (e: React.MouseEvent, template: Template) => {
        e.stopPropagation();
        setInlineEditingTemplate({ id: template.id, tempName: template.name });
    };

    const handleSaveRename = () => {
        if (!inlineEditingTemplate) return;
        const { id, tempName } = inlineEditingTemplate;
        const trimmedName = tempName.trim();

        if (!trimmedName) {
            alert("ชื่อเทมเพลตต้องไม่ว่างเปล่า");
            setInlineEditingTemplate(null);
            return;
        }

        if (templates.some(t => t.name === trimmedName && t.id !== id)) {
            alert("มีเทมเพลตชื่อนี้อยู่แล้ว");
            return; // Don't save, let user correct it
        }

        setTemplates(prev => prev.map(t => (t.id === id ? { ...t, name: trimmedName } : t)));
        setInlineEditingTemplate(null);
    };

    const handleRenameKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSaveRename();
        } else if (e.key === 'Escape') {
            setInlineEditingTemplate(null);
        }
    };


    const handleDelete = (e: React.MouseEvent, template: Template) => {
        e.stopPropagation();
        setDeleteTarget(template);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setTemplates(prev => prev.filter(t => t.id !== deleteTarget.id));
        setDeleteTarget(null);
    };

    const handleSave = (templateToSave: Template) => {
        setTemplates(prev => {
            const index = prev.findIndex(t => t.id === templateToSave.id);
            if (index > -1) {
                const newTemplates = [...prev];
                newTemplates[index] = templateToSave;
                return newTemplates;
            } else {
                return [...prev, templateToSave];
            }
        });
        setView('list');
        setEditingTemplate(null);
    };

    const handleCancel = () => {
        setView('list');
        setEditingTemplate(null);
    };

    if (view === 'editor' && editingTemplate) {
        return (
            <TemplateEditor
                template={editingTemplate}
                onSave={handleSave}
                onCancel={handleCancel}
                existingTemplateNames={templates.map(t => t.name)}
            />
        );
    }
    
    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-4xl font-bold">เทมเพลต</h1>
                <button
                    onClick={handleCreateNew}
                    className="bg-yellow-400 text-black font-semibold py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors text-base flex items-center gap-2"
                >
                    <PlusIcon />
                    สร้างเทมเพลตใหม่
                </button>
            </div>

            {templates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {templates.map(template => (
                        <div 
                            key={template.id} 
                            onClick={() => handleOpenEditor(template)}
                            className="bg-white rounded-xl border border-gray-200 shadow-sm p-3 flex flex-col justify-between transition-shadow hover:shadow-lg cursor-pointer"
                        >
                            <div>
                                {inlineEditingTemplate?.id === template.id ? (
                                    <input
                                        ref={nameInputRef}
                                        type="text"
                                        value={inlineEditingTemplate.tempName}
                                        onChange={(e) => setInlineEditingTemplate(prev => prev ? { ...prev, tempName: e.target.value } : null)}
                                        onBlur={handleSaveRename}
                                        onKeyDown={handleRenameKeyDown}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-full text-xl font-bold text-gray-800 p-1 border rounded-md bg-white shadow-inner"
                                    />
                                ) : (
                                    <h2 className="text-xl font-bold text-gray-800">{template.name}</h2>
                                )}
                                <p className="text-base text-gray-500 mt-1">{template.fields.length} ฟิลด์</p>
                            </div>
                            <div className="mt-3 pt-3 border-t border-gray-200 flex items-center justify-end gap-2">
                                <button onClick={(e) => handleDelete(e, template)} title="ลบ" className="p-2 text-gray-400 rounded-md hover:bg-gray-200 hover:text-red-500 transition-colors">
                                    <TrashIcon />
                                </button>
                                <button onClick={(e) => handleStartRename(e, template)} title="เปลี่ยนชื่อ" className="p-2 text-gray-400 rounded-md hover:bg-gray-200 hover:text-gray-700 transition-colors">
                                    <EditIcon />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 bg-white rounded-xl border-2 border-dashed border-gray-300">
                    <h2 className="text-3xl font-semibold text-gray-700">ไม่พบเทมเพลต</h2>
                    <p className="text-base text-gray-500 mt-2">เริ่มต้นโดยการสร้างเทมเพลตใหม่สำหรับเอกสารของคุณ</p>
                    <button onClick={handleCreateNew} className="mt-6 bg-yellow-400 text-black font-semibold py-2 px-5 rounded-lg hover:bg-yellow-500 transition-colors text-base">
                        สร้างเทมเพลตแรกของคุณ
                    </button>
                </div>
            )}
             <ConfirmationModal 
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title="ยืนยันการลบเทมเพลต"
                message={`คุณแน่ใจหรือไม่ว่าต้องการลบเทมเพลต "${deleteTarget?.name}"? การกระทำนี้ไม่สามารถยกเลิกได้`}
            />
        </div>
    );
};


// Editor Component
interface TemplateEditorProps {
    template: Template;
    onSave: (template: Template) => void;
    onCancel: () => void;
    existingTemplateNames: string[];
}

const TemplateEditor: React.FC<TemplateEditorProps> = ({ template, onSave, onCancel, existingTemplateNames }) => {
    const [currentTemplate, setCurrentTemplate] = useState<Template>(template);
    const [nameError, setNameError] = useState<string>('');
    const originalName = useRef(template.name);
    
    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newName = e.target.value;
        setCurrentTemplate({ ...currentTemplate, name: newName });
        
        if (newName.trim() === '') {
            setNameError('ชื่อเทมเพลตต้องไม่ว่างเปล่า');
        } else if (existingTemplateNames.includes(newName) && newName !== originalName.current) {
            setNameError('มีเทมเพลตชื่อนี้อยู่แล้ว');
        } else {
            setNameError('');
        }
    };

    const handleFieldChange = (index: number, field: Partial<Field>) => {
        const newFields = [...currentTemplate.fields];
        newFields[index] = { ...newFields[index], ...field };
        setCurrentTemplate({ ...currentTemplate, fields: newFields });
    };

    const addField = () => {
        const newField: Field = {
            id: `f_${Date.now()}`,
            name: '',
            type: 'Text',
            required: false,
        };
        setCurrentTemplate({ ...currentTemplate, fields: [...currentTemplate.fields, newField] });
    };

    const removeField = (index: number) => {
        if (currentTemplate.fields.length <= 1) {
            alert("เทมเพลตต้องมีอย่างน้อยหนึ่งฟิลด์");
            return;
        }
        const newFields = currentTemplate.fields.filter((_, i) => i !== index);
        setCurrentTemplate({ ...currentTemplate, fields: newFields });
    };
    
    const handleSaveClick = () => {
        if (currentTemplate.name.trim() === '') {
            setNameError('ชื่อเทมเพลตต้องไม่ว่างเปล่า');
            return;
        }
        if (nameError) {
            return;
        }
        onSave(currentTemplate);
    };
    
    return (
        <div className="p-6">
             <div className="flex items-center justify-between mb-4">
                <div>
                     <button
                        onClick={onCancel}
                        className="flex items-center gap-2 text-base text-gray-700 font-semibold bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors group mb-2"
                    >
                        <ChevronLeftIcon className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                        <span>กลับไปที่เทมเพลต</span>
                    </button>
                    <h1 className="text-4xl font-bold">{originalName.current ? `แก้ไขเทมเพลต` : 'สร้างเทมเพลตใหม่'}</h1>
                </div>
                 <button 
                    onClick={handleSaveClick}
                    disabled={!!nameError || currentTemplate.name.trim() === ''}
                    className="bg-yellow-400 text-black font-semibold py-2 px-5 rounded-lg hover:bg-yellow-500 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-base"
                 >
                     บันทึกเทมเพลต
                 </button>
            </div>

            <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm mb-3">
                <label htmlFor="templateName" className="block text-base font-medium text-gray-600 mb-1">ชื่อเทมเพลต</label>
                <input
                    id="templateName"
                    type="text"
                    value={currentTemplate.name}
                    onChange={handleNameChange}
                    placeholder="เช่น ใบกำกับภาษี"
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 text-base ${nameError ? 'border-red-500 ring-red-300' : 'border-gray-300 focus:ring-yellow-400'}`}
                />
                {nameError && <p className="text-sm text-red-600 mt-1">{nameError}</p>}
            </div>

            <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                <h2 className="text-3xl font-semibold mb-3">ฟิลด์</h2>
                <div className="space-y-4">
                    {currentTemplate.fields.map((field, index) => (
                        <div key={field.id} className="grid grid-cols-12 gap-4 items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                           <div className="col-span-12 md:col-span-5">
                                <label className="text-sm font-medium text-gray-500">ชื่อฟิลด์</label>
                                <input 
                                    type="text"
                                    placeholder="เช่น เลขที่ใบแจ้งหนี้"
                                    value={field.name}
                                    onChange={(e) => handleFieldChange(index, { name: e.target.value })}
                                    className="w-full mt-1 p-2 border border-gray-300 rounded-md text-base"
                                />
                           </div>
                           <div className="col-span-6 md:col-span-3">
                                <label className="text-sm font-medium text-gray-500">ประเภทข้อมูล</label>
                                <select 
                                    value={field.type}
                                    onChange={(e) => handleFieldChange(index, { type: e.target.value as Field['type'] })}
                                    className="w-full mt-1 p-2 border border-gray-300 rounded-md text-base"
                                >
                                    <option>Text</option>
                                    <option>Number</option>
                                    <option>Date</option>
                                </select>
                           </div>
                           <div className="col-span-4 md:col-span-2 flex items-end h-full pb-1">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={field.required}
                                        onChange={(e) => handleFieldChange(index, { required: e.target.checked })}
                                        className="h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400"
                                    />
                                    <span className="text-base font-medium text-gray-700">จำเป็น</span>
                                </label>
                           </div>
                           <div className="col-span-2 md:col-span-2 flex items-end justify-end h-full">
                                <button onClick={() => removeField(index)} title="ลบฟิลด์" className="p-2 text-gray-400 rounded-md hover:bg-red-100 hover:text-red-600 transition-colors">
                                    <TrashIcon />
                                </button>
                           </div>
                        </div>
                    ))}
                </div>
                <button onClick={addField} className="mt-3 bg-gray-100 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors text-base flex items-center gap-2">
                    <PlusIcon />
                    เพิ่มฟิลด์
                </button>
            </div>
        </div>
    );
};

export default TemplatePage;