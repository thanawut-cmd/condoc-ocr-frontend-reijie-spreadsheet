# Frontend Updates

## Recent Changes & Features

### External User Integration (ABB System)
- **Conditional UI**: Special interface for users with `sellerId`
- **Additional Fields**: Doc Code and Server Key inputs for external users
- **Modified Save Button**: "บันทึก และ ส่งข้อมูล ABB" for external users
- **One-time Submission**: Prevents duplicate submissions after successful send

### Enhanced OCR Data Display
- **Complete Field Display**: Shows ALL fields including null values
- **Categorized Sections**:
  - รายละเอียดใบเอกสาร (Document Details)
  - ข้อมูลผู้ซื้อ (Buyer Information)
  - ข้อมูลผู้ขาย (Seller Information)
  - ข้อมูลสถานที่ (Location Information)
  - ข้อมูลจำนวนเงิน (Amount Information)
  - ข้อมูลภาษี (Tax Information)
  - ข้อมูลอื่นๆ (Other Information)

### Thai Field Labels
```typescript
const fieldLabels: Record<string, string> = {
  'docID': 'รหัสเอกสาร',
  'docName': 'ชื่อเอกสาร',
  'docType': 'ประเภทเอกสาร',
  'buyerName': 'ชื่อผู้ซื้อ',
  'buyerTaxID': 'เลขประจำตัวผู้เสียภาษี (ผู้ซื้อ)',
  'sellerName': 'ชื่อผู้ขาย',
  'grandTotalAmount': 'ยอดรวมทั้งหมด',
  'taxCalculateRate7': 'ภาษี 7%',
  'currencyCode': 'รหัสสกุลเงิน',
  // ... more field mappings
};
```

### Improved Component Architecture
- **Fixed EditableField Component**: Resolved cross-field update issues
- **Unique Field IDs**: Each field has unique identifier to prevent state collision
- **Enhanced State Management**: Proper isolation between different form fields
- **React Key Optimization**: Better component rerendering performance

### User Experience Improvements
- **Removed Auto-save Indicator**: Eliminated confusing "บันทึกแล้ว" message
- **Manual Save Only**: Clear save action for external users
- **Error Handling**: Better feedback for failed submissions with retry capability
- **Field Grouping**: Logical organization of OCR fields for easier editing

### API Integration
- **Optimized OCR Results**: Reduced response payload by removing redundant data
- **External Token Support**: Handle authentication for iframe users
- **Base64 Encoding**: Automatic conversion of OCR data for external transmission

### EditDocumentPage Features
```typescript
// External user detection
const isExternalUser = !!user.sellerId;

// Conditional rendering for external fields
{isExternalUser && (
  <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
    <h3 className="text-lg font-semibold mb-4">ข้อมูลเพิ่มเติม</h3>
    {/* Doc Code and Server Key inputs */}
  </div>
)}

// Modified save behavior
const handleSave = async () => {
  if (isExternalUser) {
    await handleSendToABB(dataToSave);
    setHasSuccessfulSend(true);
    // Redirect after successful send
  }
  // Regular save for non-external users
};
```

### Data Transformation
- **OCR Data Processing**: Handle various response formats from backend
- **Field Mapping**: Convert technical field names to user-friendly Thai labels  
- **Line Items Support**: Special handling for product/service line items
- **Null Value Display**: Show all fields even when empty for complete data entry

### Component Structure
```
EditDocumentPage
├── Header (conditional for external users)
├── Document Information Section
├── External Fields Section (sellerId users only)
├── ScannedDataForm
│   ├── Categorized Field Sections
│   ├── EditableField Components (with unique IDs)
│   └── Line Items Table/Cards
└── Footer with Save Button
```

### State Management
- **Local State**: Immediate UI updates for responsive editing
- **Debounced Updates**: Removed auto-save to prevent confusion
- **External Integration State**: Track submission status and prevent duplicates
- **Form Validation**: Required field checks for external users

### Mobile Responsiveness
- **Responsive Design**: Optimized for both desktop and mobile viewing
- **Touch-friendly**: Improved interaction on mobile devices
- **Accordion Views**: Collapsible line items on mobile for better UX
- **Sticky Elements**: Better navigation on small screens

### Error Handling & Feedback
- **Clear Error Messages**: User-friendly error notifications in Thai
- **Retry Capability**: Allow resubmission on failure
- **Loading States**: Visual feedback during save/submit operations
- **Validation Messages**: Form validation with Thai language support

### Performance Optimizations
- **Reduced API Calls**: Optimized data fetching
- **Component Memoization**: Better React rendering performance  
- **Unique Keys**: Prevent unnecessary component re-renders
- **Efficient State Updates**: Minimize re-renders during editing

### Development Notes
- **TypeScript**: Full type safety for all components and API calls
- **React Hooks**: Modern functional component architecture
- **Conditional Rendering**: Dynamic UI based on user type
- **Form Handling**: Comprehensive form state management
- **API Integration**: Seamless backend communication