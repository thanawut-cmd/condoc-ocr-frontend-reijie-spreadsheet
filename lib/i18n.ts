export const translations = {
  en: {
    // General
    actions: 'Actions',
    allFiles: 'All Files',
    back: 'Back',
    browseDocs: 'Browse documents',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    documents: 'Documents',
    documentRound: 'Document Round',
    edit: 'Edit',
    editDocs: 'Edit Documents',
    error: 'Error',
    file: 'File',
    fileName: 'File Name',
    home: 'Home',
    loading: 'Loading...',
    new: 'New',
    no: 'No',
    notFound: 'Not Found',
    documentProcessed: 'Document processed successfully',
    documentsProcessed: '{count} documents processed successfully',
    processingDocuments: 'Processing {count} documents...',
    processing: 'Processing...',
    project: 'Project',
    save: 'Save',
    saved: 'Saved',
    saving: 'Saving...',
    saveAll: 'Save All',
    saveAllDocs: 'Save All ({count}) Documents',
    saveSelected: 'Save Selected ({count})',
    scanDate: 'Last Modified',
    searchDocs: 'Search documents...',
    select: 'Select',
    success: 'Success',
    template: 'Template',
    templates: 'Templates',
    trash: 'Trash',
    upload: 'Upload',
    uploader: 'Scanned by',
    yes: 'Yes',
    of: 'of',
    itemCount: '{count} documents',

    // Statuses
    status: {
      pending: 'Pending Review',
      queued: 'Queued',
      processing: 'Processing',
      completed: 'Completed',
      failed: 'Failed',
    },

    // Login Page
    login: {
      title: 'Sign In',
      subtitle: 'Hello, welcome to condoc.ai',
      withGoogle: 'Continue with Google',
      withMicrosoft: 'Continue with Microsoft',
      signingIn: 'Signing in...',
      or: 'or',
      emailLabel: 'Email',
      emailPlaceholder: 'Email',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Password',
      invalidCredentials: 'Invalid email or password. Please try again.',
    },

    // Sidebar
    sidebar: {
      switchProject: 'Switch Project',
      credits: 'Credits',
      left: 'left',
      logout: 'Log Out',
    },
    
    // Workspace Selection Modal
    workspaceSelection: {
      title: 'Select Workspace',
      subtitle: 'Select a workspace to continue.',
      noWorkspaces: 'No workspaces found',
      createFirst: 'Create a workspace to get started'
    },
    
    // Project Selection Modal
    projectSelection: {
      title: 'Select Project',
      subtitle: 'Select a project to continue.',
      lastUsed: 'Last used',
      docCount: '{count} documents',
      noProjects: 'No projects found',
      createFirst: 'Create a project to get started'
    },
    
    // Home Page
    homePage: {
      projectTitle: 'Project {name}',
      lastUsed: 'Last used',
      docCount: '{count} documents',
      aiScannedRecent: 'Recently AI Scanned Documents',
      addNewDocument: 'Add New Document',
      seeAll: 'See all',
      noRecentDocs: 'No recent documents',
      uploadToStart: 'Upload a document to get started',
      scanDate: 'Scan Date',
      pageCount: 'Page Count',
      processing: 'Processing...',
      processed: 'Processed',
      scannedDocuments: 'Scanned Documents',
      fileCount: '{count} files',
    },
    
    // File Upload component
    fileUpload: {
      title: 'Upload Documents',
      dragAndDrop: 'Drop files here or',
      supportedFormats: 'Supports: PDF, PNG, JPG, HEIC',
      scanWithAI: 'Scan with AI',
      readyToScan: 'Ready to scan ({count} files)',
      addMoreFiles: 'Add more files',
      clearAll: 'Clear all',
      scanAllWithAI: 'Scan all with AI ({count})',
      addDocumentsMobile: 'Add documents from device',
      uploadingTitle: 'Uploading',
      stagedTitle: 'Ready to Scan',
      uploadSummary: 'Uploaded {completed} of {total} files',
      cancelUpload: 'Cancel Upload',
      readyToScanTitle: 'Ready to scan',
      addFromFile: 'Add from file',
      aiScanner: 'AI Scanner ({count} credits)',
    },

    // Upload Modal
    uploadModal: {
        title: 'Upload File',
        description: 'Supports .JPG, .JPEG, .PNG, .WEBP, .HEIC, .PDF, max size 10MB and up to 100 pages.',
        uploadLink: 'Upload file',
        camera: 'Camera',
        selectFile: 'Select File',
    },

    // Upload Progress Modal
    uploadProgressModal: {
        title: 'Uploading {total} files...',
        titleSingle: 'Uploading 1 file...',
    },

    // Processing Modal
    processingModal: {
      title: 'AI is Processing',
      subtitle: 'This might take a moment...',
      overallProgress: 'Overall Progress',
      completed: 'Completed {completed} of {total} items',
      processingComplete: 'Processing Complete',
      summary: '{successful} successful, {failed} failed',
      editAllButton: 'Edit All Documents',
      editButton: 'Edit Document',
    },
    
    // Projects (Documents) Page
    projectsPage: {
      title: 'Documents',
      showing: 'Showing {start}–{end} ({count} documents) of {total} documents',
      page: 'Page',
      prevPage: 'Previous page',
      nextPage: 'Next page',
      docName: 'Document Name',
      scanDate: 'Scan Date',
      noDocsFound: 'No documents found',
      tryDifferentSearch: 'Try adjusting your search criteria.',
    },
    
    // Edit Document Page (Single)
    editDocPage: {
      title: 'Edit Document',
      infoScannedByAI: 'Information Scanned by AI',
      addRow: 'Add Row',
      documentInfo: 'Document Info',
      fileNames: 'File Names ({count})',
      confirmBack: {
        title: 'Confirm Go Back?',
        message: 'You have unsaved changes. If you go back, these changes will be lost.',
        confirmButton: 'Confirm and Exit',
      },
      saveModal: {
        title: 'Save Data',
        message: 'Do you want to save the data?',
        message2: 'The scan date will be updated to the current date and time.',
      },
      saveBatchModal: {
        title: 'Save All Documents?',
        message: 'You are about to save changes for {count} documents in this batch.',
        message2: 'Their "Last Modified" date will be updated to the current date and time.',
      },
    },

    // Edit Document Page (Batch)
    batchEditDocPage: {
      title: 'Edit Scanned Documents',
      byFile: 'By File',
      allFiles: 'All Files',
      noDocSelected: 'No Document Selected',
      pleaseSelect: 'Please select a document from the list above to view its data.',
      noScannedData: 'No Scanned Data Found',
      noDataForThisDoc: 'No data available for this document.',
      fileNum: '# (File)',
      fileNumLabel: 'File #',
      showAll: 'Show all {count} files...',
      showLess: 'Show less',
    },
    
    noProjectSelected: {
        title: 'No Project Selected',
        subtitle: 'Please select a project to get started.',
    },

    // Modals & General Actions
    modals: {
      discardChanges: {
          title: 'Leave this page?',
          message: 'If you leave this page, the document you are editing will not be saved and data may be lost. Do you want to continue?',
          confirmButton: 'Confirm (Leave page)',
          cancelButton: 'Cancel (Stay on page)',
      },
      deleteDoc: {
        title: 'Delete Document?',
        message: 'Are you sure you want to delete "{name}"? This action cannot be undone.',
      },
      deleteBatch: {
        title: 'Delete Scanned Batch?',
        message: 'Are you sure you want to delete this batch of {count} documents? This action cannot be undone.',
      },
      deleteSet: {
        title: 'Delete Document Set?',
        message: 'Are you sure you want to delete the set "{name}"? All documents within it will also be deleted. This action cannot be undone.',
      },
      deleteSelected: {
        title: 'Delete {count} items?',
        message: 'Are you sure you want to permanently delete the selected items? This action cannot be undone.',
      },
      permanentDelete: {
        title: 'Permanently Delete?',
        message: 'Are you sure you want to permanently delete "{name}"? This action cannot be undone.',
        confirmButton: 'Delete Permanently',
      },
      addDocument: 'Add Document',
      addDocSet: 'Add Document Set',
      selectedCount: '{count} items selected',
      move: 'Move',
      uploadedDocument: 'Uploaded Document',
    },

    // Toast Messages
    toasts: {
      docsSaved: '{count} documents saved successfully!',
      docSaved: 'Document saved successfully!',
      docDeleted: '"{name}" has been deleted.',
      docsRestored: '{count} documents restored.',
      docRestored: '"{name}" has been restored.',
      batchDeleted: 'Batch with {count} documents has been deleted.',
      filesUploaded: '{count} files uploaded and processing started!',
      uploadError: 'Error uploading {name}',
      processingError: 'Error processing files',
      ocrCompleted: 'OCR processing completed for {count} documents!',
      uploadSuccess: 'Uploaded {count} documents successfully! Processing OCR...',
      ocrTimeout: 'OCR processing is taking longer than expected',
    },
  },
  th: {
    // General
    actions: 'การดำเนินการ',
    allFiles: 'เอกสารทั้งหมด',
    back: 'กลับ',
    browseDocs: 'เลือกเอกสาร',
    cancel: 'ยกเลิก',
    confirm: 'ยืนยัน',
    delete: 'ลบ',
    documents: 'เอกสาร',
    documentRound: 'รอบเอกสาร',
    edit: 'แก้ไข',
    editDocs: 'แก้ไขเอกสาร',
    error: 'ข้อผิดพลาด',
    file: 'เอกสาร',
    fileName: 'ชื่อไฟล์',
    home: 'Home',
    loading: 'กำลังโหลด...',
    new: 'ใหม่',
    no: 'ไม่',
    notFound: 'ไม่พบ',
    documentProcessed: 'ประมวลผลเอกสารสำเร็จ',
    documentsProcessed: 'ประมวลผลเอกสาร {count} ไฟล์สำเร็จ',
    processingDocuments: 'กำลังประมวลผล {count} เอกสาร...',
    processing: 'กำลังประมวลผล...',
    project: 'โปรเจค',
    save: 'บันทึก',
    saved: 'บันทึกแล้ว',
    saving: 'กำลังบันทึก...',
    saveAll: 'บันทึกทั้งหมด',
    saveAllDocs: 'บันทึกทั้งหมด ({count}) เอกสาร',
    saveSelected: 'บันทึกรายการที่เลือก ({count})',
    scanDate: 'แก้ไขล่าสุด',
    searchDocs: 'ค้นหาเอกสาร...',
    select: 'เลือก',
    success: 'สำเร็จ',
    template: 'เทมเพลต',
    templates: 'เทมเพลต',
    trash: 'ถังขยะ',
    upload: 'อัปโหลด',
    uploader: 'ผู้สแกน',
    yes: 'ใช่',
    of: 'จาก',
    itemCount: '{count} เอกสาร',

    // Statuses
    status: {
      pending: 'รอตรวจสอบ',
      queued: 'รอประมวลผล',
      processing: 'กำลังประมวลผล',
      completed: 'เสร็จสิ้น',
      failed: 'ไม่สำเร็จ',
    },

    // Login Page
    login: {
      title: 'เข้าสู่ระบบ',
      subtitle: 'สวัสดี, ยินดีต้อนรับเข้าสู่ condoc.ai',
      withGoogle: 'เข้าสู่ระบบด้วย Google',
      withMicrosoft: 'เข้าสู่ระบบด้วย Microsoft',
      signingIn: 'กำลังเข้าสู่ระบบ...',
      or: 'หรือ',
      emailLabel: 'อีเมล',
      emailPlaceholder: 'อีเมล',
      passwordLabel: 'รหัสผ่าน',
      passwordPlaceholder: 'รหัสผ่าน',
      invalidCredentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
    },
    
    // Sidebar
    sidebar: {
      switchProject: 'เปลี่ยนโปรเจค',
      credits: 'เครดิต',
      left: 'เหลือ',
      logout: 'ออกจากระบบ',
    },
    
    // Workspace Selection Modal
    workspaceSelection: {
      title: 'เลือก Workspace',
      subtitle: 'เลือก workspace เพื่อดำเนินการต่อ',
      noWorkspaces: 'ไม่พบ workspace',
      createFirst: 'สร้าง workspace เพื่อเริ่มต้น',
    },
    
    // Project Selection Modal
    projectSelection: {
      title: 'เลือกโปรเจค',
      subtitle: 'เลือกโปรเจคเพื่อดำเนินการต่อ',
      lastUsed: 'ใช้งานล่าสุด',
      docCount: '{count} เอกสาร',
      noProjects: 'ไม่พบโปรเจค',
      createFirst: 'สร้างโปรเจคเพื่อเริ่มต้น',
    },

    // Home Page
    homePage: {
      projectTitle: 'โปรเจค {name}',
      lastUsed: 'ใช้งานล่าสุด',
      docCount: '{count} เอกสาร',
      aiScannedRecent: 'เอกสารที่ AI อ่านล่าสุด',
      addNewDocument: 'เพิ่มเอกสารใหม่',
      seeAll: 'ดูทั้งหมด',
      noRecentDocs: 'ไม่มีเอกสารล่าสุด',
      uploadToStart: 'อัปโหลดเอกสารเพื่อเริ่มต้น',
      scanDate: 'วันที่สแกน',
      pageCount: 'จำนวนหน้า',
      processing: 'กำลังประมวลผล...',
      processed: 'ประมวลผลแล้ว',
      scannedDocuments: 'เอกสารที่สแกน',
      fileCount: '{count} ไฟล์',
    },
    
    // File Upload component
    fileUpload: {
      title: 'อัปโหลดเอกสาร',
      dragAndDrop: 'วางไฟล์ที่นี่ หรือ',
      supportedFormats: 'รองรับ: PDF, PNG, JPG, HEIC',
      scanWithAI: 'สแกนเอกสารด้วย AI',
      readyToScan: 'พร้อมสแกน ({count} เอกสาร)',
      addMoreFiles: 'เพิ่มเอกสาร',
      clearAll: 'ล้างทั้งหมด',
      scanAllWithAI: 'สแกนเอกสารด้วย AI ทั้งหมด ({count})',
      addDocumentsMobile: 'เพิ่มเอกสารจากเครื่อง',
      uploadingTitle: 'กำลังอัปโหลด',
      stagedTitle: 'พร้อมที่จะสแกน',
      uploadSummary: 'อัปโหลดแล้ว {completed} จาก {total} เอกสาร',
      cancelUpload: 'ยกเลิกการอัปโหลด',
      readyToScanTitle: 'พร้อมที่จะสแกน',
      addFromFile: 'เพิ่มจากไฟล์',
      aiScanner: 'AI Scanner ({count} เครดิต)',
    },

    // Upload Modal
    uploadModal: {
        title: 'อัปโหลดเอกสาร',
        description: 'อัปโหลดเอกสาร รองรับ .JPG, .JPEG, .PNG, .WEBP, .HEIC, .PDF ขนาดสูงสุดไม่เกิน 10 MB และไม่เกิน 100 หน้า',
        uploadLink: 'อัปโหลดเอกสาร',
        camera: 'กล้อง',
        selectFile: 'เลือกเอกสาร',
    },
    
    // Upload Progress Modal
    uploadProgressModal: {
        title: 'กำลังอัปโหลด {total} เอกสาร...',
        titleSingle: 'กำลังอัปโหลด 1 เอกสาร...',
    },

    // Processing Modal
    processingModal: {
      title: 'AI กำลังประมวลผล',
      subtitle: 'อาจใช้เวลาสักครู่...',
      overallProgress: 'ความคืบหน้าโดยรวม',
      completed: 'เสร็จสิ้น {completed} จาก {total} รายการ',
      processingComplete: 'ประมวลผลเสร็จสิ้น',
      summary: '{successful} สำเร็จ, {failed} ไม่สำเร็จ',
      editAllButton: 'แก้ไขเอกสารทั้งหมด',
      editButton: 'แก้ไขเอกสาร',
    },
    
    // Projects (Documents) Page
    projectsPage: {
      title: 'เอกสาร',
      showing: 'แสดง {start}–{end} (รวม {count} เอกสาร) จากทั้งหมด {total} เอกสาร',
      page: 'หน้า',
      prevPage: 'หน้าก่อนหน้า',
      nextPage: 'หน้าถัดไป',
      docName: 'ชื่อเอกสาร',
      scanDate: 'วันที่สแกนเข้ามา',
      noDocsFound: 'ไม่พบเอกสาร',
      tryDifferentSearch: 'ลองปรับเกณฑ์การค้นหาของคุณ',
    },

    // Edit Document Page (Single)
    editDocPage: {
      title: 'แก้ไขเอกสาร',
      infoScannedByAI: 'ข้อมูลที่ AI สแกน',
      addRow: 'เพิ่มแถว',
      documentInfo: 'ข้อมูลเอกสาร',
      fileNames: 'ชื่อไฟล์ ({count})',
      confirmBack: {
        title: 'ยืนยันการย้อนกลับ?',
        message: 'คุณมีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก หากย้อนกลับ การเปลี่ยนแปลงเหล่านี้จะหายไป',
        confirmButton: 'ยืนยันและออก',
      },
      saveModal: {
        title: 'บันทึกข้อมูล',
        message: 'คุณต้องการบันทึกข้อมูลใช่หรือไม่?',
        message2: 'วันที่สแกนจะถูกอัปเดตเป็นวันและเวลาปัจจุบัน',
      },
      saveBatchModal: {
        title: 'บันทึกเอกสารทั้งหมด?',
        message: 'คุณกำลังจะบันทึกการเปลี่ยนแปลงสำหรับเอกสารทั้งหมด {count} ฉบับในรอบนี้',
        message2: 'วันที่ "แก้ไขล่าสุด" ของเอกสารจะถูกอัปเดตเป็นวันและเวลาปัจจุบัน',
      },
    },
    
    // Edit Document Page (Batch)
    batchEditDocPage: {
      title: 'แก้ไขเอกสารที่สแกน',
      byFile: 'ทีละเอกสาร',
      allFiles: 'เอกสารทั้งหมด',
      noDocSelected: 'ยังไม่ได้เลือกเอกสาร',
      pleaseSelect: 'กรุณาเลือกเอกสารจากรายการด้านบนเพื่อดูข้อมูล',
      noScannedData: 'ไม่พบข้อมูลที่สแกน',
      noDataForThisDoc: 'ไม่มีข้อมูลสำหรับแสดงผลในเอกสารนี้',
      fileNum: '# (เอกสารที่)',
      fileNumLabel: 'เอกสารที่',
      showAll: 'แสดงทั้งหมด {count} เอกสาร...',
      showLess: 'แสดงน้อยลง',
    },
    
    noProjectSelected: {
        title: 'ยังไม่ได้เลือกโปรเจค',
        subtitle: 'กรุณาเลือกโปรเจคเพื่อเริ่มต้นใช้งาน',
    },

    // Modals & General Actions
    modals: {
      discardChanges: {
          title: 'ออกจากหน้านี้หรือไม่?',
          message: 'หากออกจากหน้านี้ เอกสารที่กำลังแก้ไขจะไม่ถูกบันทึกและข้อมูลอาจหายไป คุณต้องการดำเนินการต่อหรือไม่?',
          confirmButton: 'ยืนยัน (ออกจากหน้า)',
          cancelButton: 'ยกเลิก (อยู่หน้านี้ต่อ)',
      },
      deleteDoc: {
        title: 'ลบเอกสาร?',
        message: 'คุณแน่ใจหรือไม่ว่าต้องการลบ "{name}"? การกระทำนี้ไม่สามารถยกเลิกได้',
      },
      deleteBatch: {
        title: 'ลบชุดเอกสารที่สแกน?',
        message: 'คุณแน่ใจหรือไม่ว่าต้องการลบชุดเอกสาร {count} ฉบับนี้? การกระทำนี้ไม่สามารถย้อนกลับได้',
      },
      deleteSet: {
        title: 'ลบชุดเอกสาร?',
        message: 'คุณแน่ใจหรือไม่ว่าต้องการลบชุดเอกสาร "{name}"? เอกสารทั้งหมดภายในชุดจะถูกลบด้วย การกระทำนี้ไม่สามารถยกเลิกได้',
      },
      deleteSelected: {
        title: 'ลบ {count} รายการ?',
        message: 'คุณแน่ใจหรือไม่ว่าต้องการลบรายการที่เลือกอย่างถาวร? การกระทำนี้ไม่สามารถยกเลิกได้',
      },
      permanentDelete: {
        title: 'ลบอย่างถาวร?',
        message: 'คุณแน่ใจหรือไม่ว่าต้องการลบ "{name}" อย่างถาวร? การกระทำนี้ไม่สามารถยกเลิกได้',
        confirmButton: 'ลบถาวร',
      },
      addDocument: 'เพิ่มเอกสาร',
      addDocSet: 'เพิ่มชุดเอกสาร',
      selectedCount: 'เลือกแล้ว {count} รายการ',
      move: 'ย้าย',
      uploadedDocument: 'เอกสารที่อัปโหลด',
    },

    // Toast Messages
    toasts: {
      docsSaved: 'บันทึกเอกสาร {count} ฉบับเรียบร้อยแล้ว!',
      docSaved: 'บันทึกเอกสารเรียบร้อยแล้ว!',
      docDeleted: '"{name}" ถูกลบเรียบร้อยแล้ว',
      docsRestored: 'กู้คืนเอกสาร {count} ฉบับเรียบร้อยแล้ว',
      docRestored: 'กู้คืน "{name}" เรียบร้อยแล้ว',
      batchDeleted: 'ลบชุดเอกสารสแกน {count} ฉบับเรียบร้อยแล้ว',
      filesUploaded: 'อัพโหลดไฟล์ {count} ไฟล์และเริ่มประมวลผลเรียบร้อยแล้ว!',
      uploadError: 'เกิดข้อผิดพลาดในการอัพโหลด {name}',
      processingError: 'เกิดข้อผิดพลาดในการประมวลผลไฟล์',
      ocrCompleted: 'ประมวลผล OCR เสร็จสิ้นสำหรับ {count} เอกสารแล้ว!',
      uploadSuccess: 'อัพโหลด {count} เอกสารสำเร็จ! กำลังประมวลผล OCR...',
      ocrTimeout: 'การประมวลผล OCR ใช้เวลานานกว่าที่คาดไว้',
    },
  },
};