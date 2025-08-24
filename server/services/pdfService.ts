import PDFDocument from 'pdfkit';
import fs from 'fs';

export interface FreightReport {
  driverName: string;
  period: string;
  freights: {
    freightNumber: string;
    date: string;
    route: string;
    type: string;
    grossValue: number;
    hasInvoice: boolean;
  }[];
  expenses: {
    type: string;
    description: string;
    amount: number;
    date: string;
  }[];
  summary: {
    totalCredits: number;
    totalDebits: number;
    netValue: number;
  };
}

export class PDFService {
  generateFreightReport(reportData: FreightReport): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });
        
        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Header
        doc.fontSize(18).text('LAD TRANSPORTE', { align: 'center' });
        doc.fontSize(16).text('RELATÓRIO DE ACERTO DE MOTORISTA', { align: 'center' });
        doc.moveDown();

        // Driver and period info
        doc.fontSize(12);
        doc.text(`Motorista: ${reportData.driverName}`, { align: 'left' });
        doc.text(`Período: ${reportData.period}`, { align: 'left' });
        doc.moveDown();

        // Credits section
        doc.fontSize(14).text('CRÉDITOS (Fretes Realizados)', { underline: true });
        doc.moveDown(0.5);

        let y = doc.y;
        doc.fontSize(10);
        doc.text('Frete', 50, y);
        doc.text('Data', 150, y);
        doc.text('Rota', 200, y);
        doc.text('Tipo', 350, y);
        doc.text('Valor', 450, y);
        doc.text('Nota', 500, y);

        y += 15;
        doc.moveTo(50, y).lineTo(550, y).stroke();
        y += 10;

        reportData.freights.forEach(freight => {
          doc.text(freight.freightNumber, 50, y);
          doc.text(freight.date, 150, y);
          doc.text(freight.route, 200, y);
          doc.text(freight.type, 350, y);
          doc.text(`R$ ${freight.grossValue.toFixed(2)}`, 450, y);
          doc.text(freight.hasInvoice ? 'Sim' : 'Não', 500, y);
          y += 15;
        });

        doc.moveDown();

        // Debits section
        doc.fontSize(14).text('DÉBITOS (Despesas)', { underline: true });
        doc.moveDown(0.5);

        y = doc.y;
        doc.fontSize(10);
        doc.text('Tipo', 50, y);
        doc.text('Descrição', 150, y);
        doc.text('Data', 350, y);
        doc.text('Valor', 450, y);

        y += 15;
        doc.moveTo(50, y).lineTo(550, y).stroke();
        y += 10;

        reportData.expenses.forEach(expense => {
          doc.text(expense.type, 50, y);
          doc.text(expense.description, 150, y);
          doc.text(expense.date, 350, y);
          doc.text(`R$ ${expense.amount.toFixed(2)}`, 450, y);
          y += 15;
        });

        doc.moveDown();

        // Summary section
        doc.fontSize(14).text('RESUMO FINANCEIRO', { underline: true });
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Total de Créditos: R$ ${reportData.summary.totalCredits.toFixed(2)}`);
        doc.text(`Total de Débitos: R$ ${reportData.summary.totalDebits.toFixed(2)}`);
        doc.moveDown(0.5);
        
        const netColor = reportData.summary.netValue >= 0 ? 'green' : 'red';
        doc.fillColor(netColor)
           .fontSize(14)
           .text(`VALOR LÍQUIDO: R$ ${reportData.summary.netValue.toFixed(2)}`, { align: 'right' });

        // Footer
        doc.fillColor('black')
           .fontSize(8)
           .text(`Relatório gerado em ${new Date().toLocaleString('pt-BR')}`, 
                  50, doc.page.height - 50, { align: 'center' });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  generateCompanyReport(startDate: string, endDate: string, freights: any[], expenses: any[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 50, left: 50, right: 50 } });
        
        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Header
        doc.fontSize(18).text('LAD TRANSPORTE', { align: 'center' });
        doc.fontSize(16).text('RELATÓRIO GERENCIAL', { align: 'center' });
        doc.moveDown();

        doc.fontSize(12);
        doc.text(`Período: ${startDate} até ${endDate}`, { align: 'left' });
        doc.moveDown();

        // Revenue section
        doc.fontSize(14).text('RECEITAS (Fretes Aprovados)', { underline: true });
        doc.moveDown(0.5);

        const totalRevenue = freights.reduce((sum, freight) => sum + parseFloat(freight.totalValue || '0'), 0);
        const jbsFreights = freights.filter(f => f.freightType === 'jbs');
        const gadoMagroFreights = freights.filter(f => f.freightType === 'gado_magro');

        doc.fontSize(10);
        doc.text(`Total de Fretes JBS: ${jbsFreights.length}`);
        doc.text(`Total de Fretes Gado Magro: ${gadoMagroFreights.length}`);
        doc.text(`Receita Total: R$ ${totalRevenue.toFixed(2)}`);
        doc.moveDown();

        // Expenses section
        doc.fontSize(14).text('DESPESAS', { underline: true });
        doc.moveDown(0.5);

        const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount || '0'), 0);
        doc.fontSize(10);
        doc.text(`Total de Despesas: R$ ${totalExpenses.toFixed(2)}`);
        doc.moveDown();

        // Summary
        const netProfit = totalRevenue - totalExpenses;
        doc.fontSize(14).text('RESULTADO', { underline: true });
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Receita Total: R$ ${totalRevenue.toFixed(2)}`);
        doc.text(`Despesas Totais: R$ ${totalExpenses.toFixed(2)}`);
        
        const profitColor = netProfit >= 0 ? 'green' : 'red';
        doc.fillColor(profitColor)
           .fontSize(14)
           .text(`LUCRO LÍQUIDO: R$ ${netProfit.toFixed(2)}`, { align: 'right' });

        doc.fillColor('black')
           .fontSize(8)
           .text(`Relatório gerado em ${new Date().toLocaleString('pt-BR')}`, 
                  50, doc.page.height - 50, { align: 'center' });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}