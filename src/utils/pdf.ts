import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UserProfile, Saving, Loan, Payment, Settings } from '../types';
import { formatCurrency, formatDate } from './helpers';

export const generateStatementPDF = (
  user: UserProfile,
  savings: Saving[],
  loans: Loan[],
  payments: Payment[],
  settings: Settings
) => {
  const doc = new jsPDF();

  // Header background
  doc.setFillColor(0, 51, 160); // #0033A0
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text(settings.groupName || 'Brotherhood Savings Group', 14, 20);
  doc.setFontSize(12);
  doc.text('Member Account Statement', 14, 30);

  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 48);

  // Member Info
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Member Details:', 14, 58);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${user.fullName}`, 14, 65);
  doc.text(`Phone: ${user.phone}`, 14, 71);
  doc.text(`School/Workplace: ${user.school}`, 14, 77);
  doc.text(`Status: ${user.status.toUpperCase()}`, 120, 58);
  doc.text(`ID Number: ${user.idNumber}`, 120, 65);

  let startY = 88;

  // Savings Summary Table
  doc.setFont('helvetica', 'bold');
  doc.text('Savings History', 14, startY);
  startY += 4;

  const totalSavings = savings.reduce((acc, s) => acc + s.amount, 0);

  autoTable(doc, {
    startY,
    head: [['Date', 'Type', 'Reference ID', 'Amount (UGX)']],
    body: savings.map((s) => [
      formatDate(s.createdAt),
      s.type.toUpperCase(),
      s.referenceId || 'N/A',
      formatCurrency(s.amount),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [0, 51, 160] },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Savings Balance: ${formatCurrency(totalSavings)}`, 14, finalY);

  // Loans Table
  if (loans.length > 0) {
    let loanStartY = finalY + 15;
    doc.text('Loan History & Status', 14, loanStartY);
    loanStartY += 4;

    autoTable(doc, {
      startY: loanStartY,
      head: [['Date', 'Purpose', 'Principal', 'Balance', 'Status']],
      body: loans.map((l) => [
        formatDate(l.createdAt),
        l.purpose,
        formatCurrency(l.principal),
        formatCurrency(l.balance),
        l.status.toUpperCase(),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [0, 117, 201] },
    });
  }

  doc.save(`${user.fullName.replace(/\s+/g, '_')}_Statement.pdf`);
};
