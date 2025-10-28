







import React, { useState, useEffect } from 'react';
import { EditIcon } from '../icons/EditIcon';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import AppFooter from '../AppFooter';

// This should align with App.tsx's Document type.
interface Uploader {
    name: string;
    initials: string;
}

interface Document {
  name: string;
  scanDate: string;
  template: string;
  type: 'document';
  uploader: Uploader;
  status: 'new' | 'saved' | 'trashed';
  pageCount: number;
  deletedAt?: string;
}


interface ScannedDataItem {
  id: number;
  [key: string]: any;
}

interface ViewDocumentPageProps {
  document: Document;
  onBack: () => void;
  onEdit: (document: Document) => void;
}

const generateMockScannedData = (template: Document['template']): ScannedDataItem[] => {
    const randomSuffix = () => (Math.floor(Math.random() * 900) + 100).toString();
    const randomPrice = () => Math.floor(Math.random() * 1000000) + 50000;
    const randomDate = () => {
        const date = new Date();
        date.setDate(date.getDate() - Math.floor(Math.random() * 30));
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    switch (template) {
        case 'ใบเสนอราคา': {
            const items = [
                { type: 'บริการ', cat: 'ซ่อมบำรุงอากาศยาน', group: 'บริการทางเทคนิค', name: 'บริการยกเครื่องยนต์ (Engine Overhaul)', spec: 'Rolls-Royce Trent XWB', unit: 'ครั้ง', price: 7500000 },
                { type: 'ชิ้นส่วนอะไหล่', cat: 'ชิ้นส่วนเครื่องยนต์', group: 'อะไหล่หมุนเวียน', name: 'ชุดใบพัดกังหันแรงดันสูง (HPT Blade Set)', spec: 'P/N RR-98765-B1', unit: 'ชุด', price: 2200000 },
                { type: 'บริการ', cat: 'ซ่อมบำรุงอากาศยาน', group: 'บริการทางเทคนิค', name: 'ตรวจสอบและปรับเทียบระบบ Avionics', spec: 'Honeywell Primus Epic', unit: 'เหมา', price: 450000 },
                { type: 'วัสดุสิ้นเปลือง', cat: 'เคมีภัณฑ์', group: 'น้ำมันหล่อลื่น', name: 'น้ำมันเครื่องสังเคราะห์สำหรับเครื่องยนต์เจ็ท', spec: 'Mobil Jet Oil II', unit: 'แกลลอน', price: 8000 },
            ];
            const numRows = Math.floor(Math.random() * 5) + 18; // 18 to 22 rows
            const data: ScannedDataItem[] = [];
            for (let i = 0; i < numRows; i++) {
                const item = items[Math.floor(Math.random() * items.length)];
                data.push({
                    id: i + 1,
                    'ประเภทครุภัณฑ์': item.type,
                    'หมวดครุภัณฑ์': item.cat,
                    'กลุ่มครุภัณฑ์': item.group,
                    'ชื่อคุณลักษณะ': item.name,
                    'หมายเลข Spec': item.spec,
                    'หน่วยนับ': item.unit,
                    'จำนวน': Math.floor(Math.random() * 5) + 1,
                    'ราคาต่อหน่วย': item.price
                });
            }
            return data;
        }
        case 'เอกสารการบิน': {
            const flights = [
                { prefix: 'TG', route: 'BKK-LHR', pax: 320 },
                { prefix: 'WE', route: 'DMK-CNX', pax: 189 },
                { prefix: 'FD', route: 'BKK-HKT', pax: 175 },
                { prefix: 'SL', route: 'DMK-HDY', pax: 180 },
                { prefix: 'PG', route: 'BKK-USM', pax: 70 },
            ];
            const numRows = Math.floor(Math.random() * 5) + 18; // 18 to 22 rows
            const data: ScannedDataItem[] = [];
            for (let i = 0; i < numRows; i++) {
                const flight = flights[Math.floor(Math.random() * flights.length)];
                data.push({
                    id: i + 1,
                    'ประเภทเอกสาร': 'Flight Manifest',
                    'เที่ยวบิน': `${flight.prefix}${randomSuffix()}`,
                    'เส้นทาง': flight.route,
                    'วันที่': randomDate(),
                    'จำนวนผู้โดยสาร': flight.pax - Math.floor(Math.random() * 20)
                });
            }
            return data;
        }
        case 'สัญญาเช่า': {
            const contracts = [
                { type: 'เช่าเครื่องยนต์', code: 'LEASE-ENG', party: 'Rolls-Royce plc', value: randomPrice() },
                { type: 'เช่าอาคาร', code: 'LEASE-BLD', party: 'Airports of Thailand PCL', value: randomPrice() / 2 },
                { type: 'เช่ารถยนต์', code: 'LEASE-VEH', party: 'Toyota Leasing Thailand', value: randomPrice() / 10 },
                { type: 'เช่าอุปกรณ์ IT', code: 'LEASE-IT', party: 'IBM Thailand', value: randomPrice() / 5 },
            ];
            const numRows = Math.floor(Math.random() * 5) + 18; // 18 to 22 rows
            const data: ScannedDataItem[] = [];
            for (let i = 0; i < numRows; i++) {
                const contract = contracts[Math.floor(Math.random() * contracts.length)];
                data.push({
                    id: i + 1,
                    'ประเภทสัญญา': contract.type,
                    'รหัสสัญญา': `${contract.code}-${randomSuffix()}`,
                    'คู่สัญญา': contract.party,
                    'วันเริ่มสัญญา': randomDate(),
                    'วันสิ้นสุดสัญญา': randomDate(),
                    'มูลค่า': contract.value
                });
            }
            return data;
        }
         case 'รายงานการขาย': {
            const regions = ['เอเชียตะวันออกเฉียงใต้', 'ยุโรป', 'อเมริกาเหนือ', 'โอเชียเนีย', 'ตะวันออกกลาง'];
            const numRows = Math.floor(Math.random() * 5) + 18; // 18 to 22 rows
            const data: ScannedDataItem[] = [];
            for (let i = 0; i < numRows; i++) {
                data.push({
                    id: i + 1,
                    'ไตรมาส': `Q${Math.floor(Math.random() * 4) + 1}`,
                    'ปี': 2024,
                    'ยอดขาย': randomPrice() * (Math.floor(Math.random() * 8) + 3),
                    'ภูมิภาค': regions[i % regions.length]
                });
            }
            return data;
        }
        default: {
            const numRows = Math.floor(Math.random() * 5) + 18; // 18 to 22 rows
            const data: ScannedDataItem[] = [];
            for (let i = 0; i < numRows; i++) {
                data.push({
                    id: i + 1,
                    'ข้อมูล': `ตัวอย่าง ${randomSuffix()}`,
                    'รายละเอียด': `ไม่มีเทมเพลตที่ตรงกัน #${i + 1}`,
                    'ค่า': Math.random() * 1000
                });
            }
            return data;
        }
    }
};

const ViewDocumentPage: React.FC<ViewDocumentPageProps> = ({ document, onBack, onEdit }) => {
  const [scannedData, setScannedData] = useState<ScannedDataItem[]>([]);

  useEffect(() => {
    setScannedData(generateMockScannedData(document.template));
  }, [document]);
  
  const tableHeaders = scannedData.length > 0 ? Object.keys(scannedData[0]).filter(key => key !== 'id') : [];
  
  return (
    <div className="view-document-page min-h-screen flex flex-col bg-[#F2F2F7] animate-slide-in-right">
      <header className="view-document-header sticky top-0 bg-gray-50/95 backdrop-blur-sm z-30 px-6 py-4 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-base text-gray-700 font-semibold bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors group flex-shrink-0"
            >
              <ChevronLeftIcon className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
              <span>กลับ</span>
            </button>
            <h1 className="text-3xl font-bold text-gray-900 truncate">ดูรายละเอียดเอกสาร</h1>
          </div>
          <button
            onClick={() => onEdit(document)}
            className="flex items-center gap-2 bg-yellow-400 text-black font-semibold py-2 px-5 rounded-lg hover:bg-yellow-500 transition-colors text-base flex-shrink-0"
          >
            <EditIcon />
            <span>แก้ไขเอกสาร</span>
          </button>
        </div>
      </header>

      <main className="view-document-body flex-1">
        <div className="space-y-6 p-6 max-w-5xl mx-auto pb-6">
          <div className="flex items-center gap-x-6 gap-y-2 flex-wrap bg-white px-4 py-3 rounded-lg border border-gray-200 shadow-sm">
            <div className="text-base">
              <span className="font-medium text-gray-500">โปรเจค: </span>
              <span className="text-gray-800 font-semibold">{document.template}</span>
            </div>
            <div className="text-base">
              <span className="font-medium text-gray-500">ชื่อไฟล์: </span>
              <span className="text-gray-800 font-semibold">{document.name}</span>
            </div>
            <div className="text-base">
              <span className="font-medium text-gray-500">วันที่สแกน: </span>
              <span className="text-gray-800 font-semibold">{document.scanDate}</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-3xl font-semibold mb-4">ข้อมูลที่ AI สแกน ({scannedData.length} รายการ)</h2>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full border-collapse text-base min-w-[800px]">
                <thead className="bg-slate-50 text-sm text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-center border-b border-r border-slate-200">#</th>
                    {tableHeaders.map(header => (
                      <th key={header} className="px-4 py-3 font-semibold border-b border-r border-slate-200">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {scannedData.map(item => (
                    <tr key={item.id}>
                      <td className="px-4 py-2 text-center text-gray-800 font-medium border-b border-r border-slate-200">{item.id}</td>
                      {tableHeaders.map(header => (
                        <td
                          key={header}
                          className="px-4 py-2 text-gray-800 border-b border-r border-slate-200 truncate"
                          title={String(item[header])}
                        >
                          {String(item[header])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
      <div className="view-document-footer">
        <AppFooter />
      </div>
    </div>
  );
};

export default ViewDocumentPage;
