import PDFDocument from 'pdfkit';
import { storage } from '../storage';

export class PDFService {
  async generateDriverSettlementReport(driverId: number, startDate: string, endDate: string): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      try {
        // Get driver information
        const driver = await storage.getDriver(driverId);

        if (!driver) {
          throw new Error('Motorista não encontrado');
        }

        // Get approved freights for the driver in the period
        const freightsResult = await storage.getFreights();
        const allFreights = freightsResult.freights || [];
        
        console.log(`[PDF DEBUG] Driver ID: ${driverId}, Period: ${startDate} to ${endDate}`);
        console.log(`[PDF DEBUG] Total freights found: ${allFreights.length}`);
        
        const freights = allFreights.filter(f => {
          const freightDate = new Date(f.freightDate || new Date()).toISOString().split('T')[0];
          const matches = f.driverId === driverId && f.status === 'approved' && 
                         freightDate >= startDate && freightDate <= endDate;
          
          if (f.driverId === driverId) {
            console.log(`[PDF DEBUG] Freight ${f.freightNumber}: status=${f.status}, date=${freightDate}, matches=${matches}`);
          }
          
          return matches;
        });
        
        console.log(`[PDF DEBUG] Filtered freights: ${freights.length}`);

        // Get expenses for each freight
        const freightExpenses = await Promise.all(
          freights.map(async (freight) => {
            const expenses = await storage.getFreightExpenses(freight.id);
            const totalExpenses = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
            return { ...freight, expenses, totalExpenses };
          })
        );

        // Calculate totals
        const totalCredits = freightExpenses.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
        const totalDebits = freightExpenses.reduce((sum, f) => {
          const expenses = f.totalExpenses || 0;
          const transportadoraFee = parseFloat(f.transporterFee || '0');
          return sum + expenses + transportadoraFee;
        }, 0);
        const netAmount = totalCredits - totalDebits;

        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 40, bottom: 40, left: 40, right: 40 }
        });
        
        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Configure timezone for Brazil
        const now = new Date();
        const brazilTime = now.toLocaleString('pt-BR', { 
          timeZone: 'America/Sao_Paulo',
          day: '2-digit',
          month: '2-digit', 
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });

        // Header with better spacing
        doc.fillColor('#ff6b35')
           .fontSize(28)
           .font('Helvetica-Bold')
           .text('LAD TRANSPORTE', { align: 'center' });
        
        doc.moveDown(0.5);
        
        doc.fillColor('#333333')
           .fontSize(16)
           .font('Helvetica-Bold')
           .text('RELATÓRIO DE ACERTO DE MOTORISTA', { align: 'center' });
        
        doc.moveDown(0.3);
        
        doc.fontSize(11)
           .font('Helvetica')
           .text(`Período: ${new Date(startDate).toLocaleDateString('pt-BR')} até ${new Date(endDate).toLocaleDateString('pt-BR')}`, { align: 'center' });
        
        doc.fontSize(9)
           .fillColor('#666666')
           .text(`Gerado em: ${brazilTime}`, { align: 'center' });
        
        doc.moveDown(1.5);

        // Driver Info in a box
        const startY = doc.y;
        doc.rect(40, startY, 515, 80)
           .fillAndStroke('#f8f9fa', '#dee2e6');
        
        doc.fillColor('#ff6b35')
           .fontSize(12)
           .font('Helvetica-Bold')
           .text('INFORMAÇÕES DO MOTORISTA', 50, startY + 10);
        
        doc.fillColor('#333333')
           .fontSize(11)
           .font('Helvetica')
           .text(`Nome: ${driver.name}`, 50, startY + 30)
           .text(`CPF: ${driver.document}`, 50, startY + 45)
           .text(`Telefone: ${driver.phone || 'Não informado'}`, 50, startY + 60);
        
        doc.y = startY + 90;

        if (freightExpenses.length > 0) {
          // Table header
          doc.fillColor('#ff6b35')
             .fontSize(14)
             .font('Helvetica-Bold')
             .text('FRETES REALIZADOS NO PERÍODO', { underline: true });
          
          doc.moveDown(0.8);

          // Table header background
          const headerY = doc.y;
          doc.rect(40, headerY, 515, 25)
             .fillAndStroke('#ff6b35', '#ff6b35');

          // Table headers
          doc.fillColor('white')
             .fontSize(8)
             .font('Helvetica-Bold')
             .text('Data', 45, headerY + 8)
             .text('Nº', 80, headerY + 8)
             .text('Cliente/Fazenda', 110, headerY + 8)
             .text('Tipo', 220, headerY + 8)
             .text('Km', 250, headerY + 8)
             .text('Valor', 280, headerY + 8)
             .text('Despesas', 330, headerY + 8)
             .text('Líquido', 380, headerY + 8)
             .text('NF', 430, headerY + 8);

          doc.y = headerY + 30;

          // Table rows with alternating colors
          let rowIndex = 0;
          for (const freight of freightExpenses) {
            const freightValue = parseFloat(freight.totalValue || '0');
            const transportadoraFee = parseFloat(freight.transporterFee || '0');
            const netValue = freightValue - freight.totalExpenses - transportadoraFee;
            const currentY = doc.y;
            
            // Calculate row height based on content
            const hasExpenses = freight.expenses.length > 0;
            const rowHeight = hasExpenses ? 60 : 35;
            
            // Alternating row background
            const rowColor = rowIndex % 2 === 0 ? '#ffffff' : '#f8f9fa';
            doc.rect(40, currentY, 515, rowHeight)
               .fillAndStroke(rowColor, '#dee2e6');

            doc.fillColor('#333333')
               .fontSize(7)
               .font('Helvetica')
               .text(new Date(freight.freightDate || new Date()).toLocaleDateString('pt-BR'), 45, currentY + 5)
               .text(freight.ladNumber || freight.freightNumber, 80, currentY + 5)
               .text(freight.freightType === 'jbs' ? 'JBS' : 'G.Magro', 220, currentY + 5)
               .text(`${freight.kilometers || 0}km`, 250, currentY + 5)
               .text(`R$ ${freightValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 280, currentY + 5)
               .text(`R$ ${(freight.totalExpenses + transportadoraFee).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 330, currentY + 5)
               .text(`R$ ${netValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 380, currentY + 5)
               .text(freight.hasInvoice ? 'SIM' : 'NÃO', 430, currentY + 5);

            // Customer/Farm name on second line
            const customerText = freight.customer ? `${freight.customer.name}${freight.customer.address ? ` (${freight.customer.address})` : ''}` : '-';
            doc.fontSize(6)
               .fillColor('#555555')
               .text(customerText, 45, currentY + 17, { width: 170 });

            // Show expenses breakdown INCLUDING transportadora fee as driver expense
            if (hasExpenses || freight.transporterFee > 0) {
              let expensesList = '';
              
              if (freight.expenses?.length > 0) {
                expensesList = freight.expenses
                  .map(exp => `${exp.expenseType}: R$ ${parseFloat(exp.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
                  .join(' • ');
              }
              
              // Add transportadora fee as driver expense (discount from freight value)
              if (freight.transporterFee > 0) {
                const transportadoraText = `Taxa Transportadora: R$ ${parseFloat(freight.transporterFee).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                expensesList = expensesList ? `${expensesList} • ${transportadoraText}` : transportadoraText;
              }
              
              if (expensesList) {
                doc.fontSize(6)
                   .fillColor('#666666')
                   .text(`Despesas: ${expensesList}`, 45, currentY + 35, { width: 470 });
              }
            }

            doc.y = currentY + rowHeight + 5;
            rowIndex++;
          }

          // Total section
          const totalY = doc.y + 10;
          doc.rect(40, totalY, 515, 25)
             .fillAndStroke('#ff6b35', '#ff6b35');

          doc.fillColor('white')
             .fontSize(10)
             .font('Helvetica-Bold')
             .text('TOTAIS', 220, totalY + 8)
             .text(`R$ ${totalCredits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 280, totalY + 8)
             .text(`R$ ${totalDebits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 330, totalY + 8)
             .text(`R$ ${netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 380, totalY + 8);

          doc.y = totalY + 35;

        } else {
          // No data message
          const noDataY = doc.y;
          doc.rect(40, noDataY, 515, 60)
             .fillAndStroke('#f8f9fa', '#dee2e6');
             
          doc.fillColor('#666666')
             .fontSize(12)
             .font('Helvetica')
             .text('Nenhum frete aprovado encontrado para o período selecionado.', 60, noDataY + 25);
             
          doc.y = noDataY + 70;
        }

        doc.moveDown(1);

        // Summary section with better formatting
        const summaryY = doc.y;
        doc.rect(40, summaryY, 515, 100)
           .fillAndStroke('#e3f2fd', '#1976d2');

        doc.fillColor('#1976d2')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text('RESUMO FINANCEIRO', 50, summaryY + 10);

        doc.fillColor('#333333')
           .fontSize(12)
           .font('Helvetica')
           .text(`Total de Créditos (Fretes): R$ ${totalCredits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 50, summaryY + 35)
           .text(`${freightExpenses.length} frete(s) aprovado(s) no período`, 70, summaryY + 50);
           
        doc.text(`Total de Débitos (Despesas): R$ ${totalDebits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 50, summaryY + 65);
        
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .fillColor(netAmount >= 0 ? '#388e3c' : '#d32f2f')
           .text(`VALOR LÍQUIDO: R$ ${netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 50, summaryY + 80)
           .fontSize(10)
           .fillColor('#666666')
           .font('Helvetica')
           .text(`(${netAmount >= 0 ? 'A receber pelo motorista' : 'Saldo devedor'})`, 280, summaryY + 85);

        doc.y = summaryY + 110;

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  async generateCompanyFinancialReport(startDate: string, endDate: string): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      try {
        // Get approved freights in the period
        const freightsResult = await storage.getFreights();
        const allFreights = freightsResult.freights || [];
        const freights = allFreights.filter(f => {
          if (f.status !== 'approved') return false;
          
          // Convert dates to YYYY-MM-DD format for comparison
          const freightDate = new Date(f.freightDate || new Date()).toISOString().split('T')[0];
          return freightDate >= startDate && freightDate <= endDate;
        });

        // Get all expenses for the freights
        const allExpenses = [];
        for (const freight of freights) {
          const expenses = await storage.getFreightExpenses(freight.id);
          allExpenses.push(...expenses);
        }

        // Calculate totals by freight type - showing total billed (freight value)
        const jbsFreights = freights.filter(f => f.freightType === 'jbs');
        const gadoMagroFreights = freights.filter(f => f.freightType === 'gado_magro');

        const jbsTotalBilled = jbsFreights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
        const gadoMagroTotalBilled = gadoMagroFreights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
        const totalBilled = jbsTotalBilled + gadoMagroTotalBilled;
        
        // Calculate transportadora fees (company profit from freights)
        const jbsTransportadoraFees = jbsFreights.reduce((sum, f) => sum + parseFloat(f.transporterFee || '0'), 0);
        const gadoMagroTransportadoraFees = gadoMagroFreights.reduce((sum, f) => sum + parseFloat(f.transporterFee || '0'), 0);
        const totalTransportadoraFees = jbsTransportadoraFees + gadoMagroTransportadoraFees;

        // Get COMPANY expenses from expenses table (NOT freight expenses which are driver expenses)  
        const companyExpensesResult = await storage.getExpenses();
        const companyExpenses = companyExpensesResult.expenses || [];
        const expensesByCategory: Record<string, number> = {};
        
        // Only process approved expenses
        const approvedExpenses = companyExpenses.filter(exp => exp.status === 'approved');
        for (const expense of approvedExpenses) {
          const category = expense.description || 'Outros';
          expensesByCategory[category] = (expensesByCategory[category] || 0) + parseFloat(expense.amount);
        }
        
        const totalExpenses = Object.values(expensesByCategory).reduce((sum, amount) => sum + amount, 0);
        const netProfit = totalTransportadoraFees - totalExpenses; // Company profit = transportadora fees minus COMPANY expenses

        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 40, bottom: 40, left: 40, right: 40 }
        });
        
        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Configure timezone for Brazil
        const now = new Date();
        const brazilTime = now.toLocaleString('pt-BR', { 
          timeZone: 'America/Sao_Paulo',
          day: '2-digit',
          month: '2-digit', 
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });

        // Header
        doc.fillColor('#ff6b35')
           .fontSize(28)
           .font('Helvetica-Bold')
           .text('LAD TRANSPORTE', { align: 'center' });
        
        doc.moveDown(0.5);
        
        doc.fillColor('#333333')
           .fontSize(16)
           .font('Helvetica-Bold')
           .text('RELATÓRIO FINANCEIRO GERENCIAL', { align: 'center' });
        
        doc.moveDown(0.3);
        
        doc.fontSize(11)
           .font('Helvetica')
           .text(`Período: ${new Date(startDate).toLocaleDateString('pt-BR')} até ${new Date(endDate).toLocaleDateString('pt-BR')}`, { align: 'center' });
        
        doc.fontSize(9)
           .fillColor('#666666')
           .text(`Gerado em: ${brazilTime}`, { align: 'center' });
        
        doc.moveDown(1.5);

        // Executive Summary in cards
        doc.fillColor('#ff6b35')
           .fontSize(16)
           .font('Helvetica-Bold')
           .text('RESUMO EXECUTIVO', { underline: true });

        doc.moveDown(1);

        // Revenue card
        const revenueY = doc.y;
        doc.rect(40, revenueY, 160, 60)
           .fillAndStroke('#e8f5e8', '#4caf50');
        
        doc.fillColor('#4caf50')
           .fontSize(10)
           .font('Helvetica-Bold')
           .text('FATURAMENTO TOTAL', 50, revenueY + 8);
           
        doc.fillColor('#333333')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text(`R$ ${totalBilled.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 50, revenueY + 25);
           
        doc.fontSize(9)
           .font('Helvetica')
           .text(`${freights.length} frete(s) aprovado(s)`, 50, revenueY + 45);

        // Transportadora Fees (Company Revenue) card
        doc.rect(220, revenueY, 160, 60)
           .fillAndStroke('#fff3e0', '#ff9800');
        
        doc.fillColor('#ff9800')
           .fontSize(10)
           .font('Helvetica-Bold')
           .text('TAXAS TRANSPORTADORA', 230, revenueY + 8);
           
        doc.fillColor('#333333')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text(`R$ ${totalTransportadoraFees.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 230, revenueY + 25);
           
        doc.fontSize(9)
           .font('Helvetica')
           .text('Lucro direto dos fretes', 230, revenueY + 45);

        // Expenses card
        doc.rect(400, revenueY, 160, 60)
           .fillAndStroke('#ffebee', '#f44336');
        
        doc.fillColor('#f44336')
           .fontSize(10)
           .font('Helvetica-Bold')
           .text('DESPESAS TOTAIS', 410, revenueY + 8);
           
        doc.fillColor('#333333')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text(`R$ ${totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 410, revenueY + 25);
           
        doc.fontSize(9)
           .font('Helvetica')
           .text('Despesas operacionais', 410, revenueY + 45);

        // Net Profit summary card (centered below with proper spacing)
        const profitY = revenueY + 80;
        doc.rect(180, profitY, 240, 70)
           .fillAndStroke('#e3f2fd', '#2196f3');
        
        doc.fillColor('#2196f3')
           .fontSize(12)
           .font('Helvetica-Bold')
           .text('LUCRO LÍQUIDO FINAL', 200, profitY + 10);
           
        doc.fillColor('#333333')
           .fontSize(18)
           .font('Helvetica-Bold')
           .text(`R$ ${netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 200, profitY + 30);
           
        doc.fontSize(10)
           .font('Helvetica')
           .text('Taxas Transportadora - Despesas LAD', 200, profitY + 55);

        doc.y = profitY + 90;

        // Analysis by freight type with better spacing
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text('ANÁLISE POR TIPO DE FRETE', { underline: true });

        doc.moveDown(0.8);

        // Table header
        const tableY = doc.y;
        doc.rect(40, tableY, 515, 25)
           .fillAndStroke('#ff6b35', '#ff6b35');

        doc.fillColor('white')
           .fontSize(9)
           .font('Helvetica-Bold')
           .text('Tipo de Frete', 50, tableY + 8)
           .text('Quantidade', 150, tableY + 8)
           .text('Receita Total', 220, tableY + 8)
           .text('Receita Média', 320, tableY + 8)
           .text('Participação', 450, tableY + 8);

        doc.y = tableY + 30;

        // JBS row
        const jbsY = doc.y;
        doc.rect(40, jbsY, 515, 20)
           .fillAndStroke('#ffffff', '#dee2e6');
           
        doc.fillColor('#333333')
           .fontSize(9)
           .font('Helvetica')
           .text('JBS (Planilha)', 50, jbsY + 6)
           .text(`${jbsFreights.length}`, 150, jbsY + 6)
           .text(`R$ ${jbsTotalBilled.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 220, jbsY + 6)
           .text(`R$ ${jbsFreights.length > 0 ? (jbsTotalBilled / jbsFreights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`, 320, jbsY + 6)
           .text(`${totalBilled > 0 ? ((jbsTotalBilled / totalBilled) * 100).toFixed(1) : '0'}%`, 450, jbsY + 6);

        // Gado Magro row
        const gadoY = jbsY + 25;
        doc.rect(40, gadoY, 515, 20)
           .fillAndStroke('#f8f9fa', '#dee2e6');
           
        doc.fillColor('#333333')
           .fontSize(9)
           .font('Helvetica')
           .text('Gado Magro (Manual)', 50, gadoY + 6)
           .text(`${gadoMagroFreights.length}`, 150, gadoY + 6)
           .text(`R$ ${gadoMagroTotalBilled.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 220, gadoY + 6)
           .text(`R$ ${gadoMagroFreights.length > 0 ? (gadoMagroTotalBilled / gadoMagroFreights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`, 320, gadoY + 6)
           .text(`${totalBilled > 0 ? ((gadoMagroTotalBilled / totalBilled) * 100).toFixed(1) : '0'}%`, 450, gadoY + 6);

        doc.y = gadoY + 30;

        // Company expenses section (only from expenses table)
        if (Object.keys(expensesByCategory).length > 0) {
          doc.fillColor('#ff6b35')
             .fontSize(14)
             .font('Helvetica-Bold')
             .text('DESPESAS DA TRANSPORTADORA', { underline: true });

          doc.moveDown(1);

          const expenseY = doc.y;
          doc.rect(40, expenseY, 515, Math.max(Object.keys(expensesByCategory).length * 25, 50) + 20)
             .fillAndStroke('#fff3e0', '#ff9800');

          let currentExpenseY = expenseY + 15;
          Object.entries(expensesByCategory).forEach(([category, amount]) => {
            doc.fillColor('#333333')
               .fontSize(11)
               .font('Helvetica')
               .text(`• ${category}: R$ ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 50, currentExpenseY);
            
            doc.fontSize(9)
               .fillColor('#666666')
               .text(`(${totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(1) : '0'}% do total)`, 350, currentExpenseY);
            
            currentExpenseY += 25;
          });

          doc.y = currentExpenseY + 15;
        } else {
          doc.fillColor('#666666')
             .fontSize(11)
             .font('Helvetica')
             .text('Nenhuma despesa da transportadora registrada no período.');
          doc.moveDown(1);
        }

        // Operational summary with better spacing
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text('RESUMO OPERACIONAL', { underline: true });

        doc.moveDown(1);

        // Key Performance Indicators
        doc.fillColor('#333333')
           .fontSize(12)
           .font('Helvetica-Bold')
           .text('Indicadores de Performance:');
           
        doc.moveDown(0.3);
        
        doc.fontSize(10)
           .font('Helvetica')
           .text(`• Total de Fretes Aprovados: ${freights.length}`)
           .text(`• Faturamento Médio por Frete: R$ ${freights.length > 0 ? (totalBilled / freights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`)
           .text(`• Taxa Média por Frete: R$ ${freights.length > 0 ? (totalTransportadoraFees / freights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`);

        doc.moveDown(1);

        // Financial Analysis
        doc.fontSize(12)
           .font('Helvetica-Bold')
           .text('Análise Financeira:');
           
        doc.moveDown(0.3);
        
        doc.fontSize(10)
           .font('Helvetica')
           .text(`• Margem de Lucro: ${totalTransportadoraFees > 0 ? ((netProfit / totalTransportadoraFees) * 100).toFixed(2) : '0'}%`)
           .text(`• Eficiência Operacional: ${totalExpenses > 0 ? ((totalTransportadoraFees / totalExpenses) * 100).toFixed(2) : '∞'}%`)
           .text(`• Rentabilidade: ${totalBilled > 0 ? ((totalTransportadoraFees / totalBilled) * 100).toFixed(2) : '0'}%`);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}