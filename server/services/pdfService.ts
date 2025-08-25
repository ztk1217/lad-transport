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
          const freightDate = new Date(f.freightDate).toISOString().split('T')[0];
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
        const totalDebits = freightExpenses.reduce((sum, f) => sum + f.totalExpenses, 0);
        const netAmount = totalCredits - totalDebits;

        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });
        
        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Header
        doc.fillColor('#ff6b35')
           .fontSize(24)
           .text('LAD TRANSPORTE', { align: 'center' });
        
        doc.fillColor('#333333')
           .fontSize(18)
           .text('RELATÓRIO DE ACERTO DE MOTORISTA', { align: 'center' });
        
        doc.fontSize(12)
           .text(`Período: ${new Date(startDate).toLocaleDateString('pt-BR')} a ${new Date(endDate).toLocaleDateString('pt-BR')}`, { align: 'center' });
        
        doc.moveDown(2);

        // Driver Info
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .text('INFORMAÇÕES DO MOTORISTA', { underline: true });
        
        doc.fillColor('#333333')
           .fontSize(10)
           .text(`Nome: ${driver.name}`)
           .text(`CPF: ${driver.document}`)
           .text(`Telefone: ${driver.phone || 'Não informado'}`)
           .text(`Data de Geração: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`);
        
        doc.moveDown(1);

        if (freightExpenses.length > 0) {
          // Table header
          doc.fillColor('#ff6b35')
             .fontSize(12)
             .text('FRETES REALIZADOS', { underline: true });
          
          doc.moveDown(0.5);

          // Table headers
          const startY = doc.y;
          doc.fillColor('#333333')
             .fontSize(8)
             .text('Data', 50, startY)
             .text('Frete', 90, startY)
             .text('Rota', 160, startY)
             .text('Tipo', 280, startY)
             .text('Km', 320, startY)
             .text('Valor Frete', 350, startY)
             .text('Despesas', 420, startY)
             .text('Líquido', 480, startY)
             .text('NF', 530, startY);

          // Line under headers
          doc.moveTo(50, doc.y + 5)
             .lineTo(550, doc.y + 5)
             .stroke();

          doc.moveDown(0.5);

          // Table rows
          for (const freight of freightExpenses) {
            const freightValue = parseFloat(freight.totalValue || '0');
            const netValue = freightValue - freight.totalExpenses;
            const currentY = doc.y;

            doc.fontSize(7)
               .text(new Date(freight.freightDate).toLocaleDateString('pt-BR'), 50, currentY)
               .text(freight.freightNumber, 90, currentY)
               .text(`${freight.origin} → ${freight.destination}`, 160, currentY)
               .text(freight.freightType === 'jbs' ? 'JBS' : 'G.Magro', 280, currentY)
               .text(`${freight.kilometers || 0}`, 320, currentY)
               .text(`R$ ${freightValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 350, currentY)
               .text(`R$ ${freight.totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 420, currentY)
               .text(`R$ ${netValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 480, currentY)
               .text(freight.hasInvoice ? 'SIM' : 'NÃO', 530, currentY);

            doc.moveDown(0.3);

            // Show expenses if any
            if (freight.expenses.length > 0) {
              doc.fontSize(6)
                 .fillColor('#666666')
                 .text(`Despesas: ${freight.expenses.map(exp => `${exp.expenseType}: R$ ${parseFloat(exp.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`).join(' | ')}`, 50, doc.y);
              doc.moveDown(0.2);
            }

            doc.fillColor('#333333');
          }

          // Total line
          doc.moveTo(50, doc.y + 5)
             .lineTo(550, doc.y + 5)
             .stroke();

          doc.moveDown(0.5);

          doc.fillColor('#ff6b35')
             .fontSize(9)
             .text('TOTAL GERAL', 280, doc.y)
             .text(`R$ ${totalCredits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 350, doc.y)
             .text(`R$ ${totalDebits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 420, doc.y)
             .text(`R$ ${netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 480, doc.y);

        } else {
          doc.fillColor('#666666')
             .fontSize(12)
             .text('Nenhum frete aprovado encontrado para o período selecionado.', { align: 'center' });
        }

        doc.moveDown(2);

        // Summary
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .text('RESUMO FINANCEIRO', { underline: true });

        doc.moveDown(0.5);

        doc.fillColor('#333333')
           .fontSize(10)
           .text(`Total de Créditos: R$ ${totalCredits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${freightExpenses.length} frete(s) aprovado(s))`)
           .text(`Total de Débitos: R$ ${totalDebits.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (Despesas da viagem)`)
           .text(`Valor Líquido a Receber: R$ ${netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${netAmount >= 0 ? 'A receber' : 'Saldo devedor'})`);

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
          const freightDate = new Date(f.freightDate).toISOString().split('T')[0];
          return freightDate >= startDate && freightDate <= endDate;
        });

        // Get all expenses for the freights
        const allExpenses = [];
        for (const freight of freights) {
          const expenses = await storage.getFreightExpenses(freight.id);
          allExpenses.push(...expenses);
        }

        // Calculate totals by freight type
        const jbsFreights = freights.filter(f => f.freightType === 'jbs');
        const gadoMagroFreights = freights.filter(f => f.freightType === 'gado_magro');

        const jbsRevenue = jbsFreights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
        const gadoMagroRevenue = gadoMagroFreights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
        const totalRevenue = jbsRevenue + gadoMagroRevenue;

        const totalExpenses = allExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
        const netProfit = totalRevenue - totalExpenses;

        // Group expenses by category
        const expensesByCategory = allExpenses.reduce((acc, exp) => {
          acc[exp.expenseType] = (acc[exp.expenseType] || 0) + parseFloat(exp.amount);
          return acc;
        }, {} as Record<string, number>);

        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });
        
        const buffers: Buffer[] = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        // Header
        doc.fillColor('#ff6b35')
           .fontSize(24)
           .text('LAD TRANSPORTE', { align: 'center' });
        
        doc.fillColor('#333333')
           .fontSize(18)
           .text('RELATÓRIO FINANCEIRO GERENCIAL', { align: 'center' });
        
        doc.fontSize(12)
           .text(`Período: ${new Date(startDate).toLocaleDateString('pt-BR')} a ${new Date(endDate).toLocaleDateString('pt-BR')}`, { align: 'center' });
        
        doc.fontSize(10)
           .text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, { align: 'center' });
        
        doc.moveDown(2);

        // Summary Cards
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .text('RESUMO EXECUTIVO', { underline: true });

        doc.moveDown(0.5);

        doc.fillColor('#28a745')
           .fontSize(12)
           .text(`Receitas Totais: R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
           .text(`${freights.length} frete(s) aprovado(s)`);

        doc.moveDown(0.5);

        doc.fillColor('#dc3545')
           .fontSize(12)
           .text(`Despesas Totais: R$ ${totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
           .text('Despesas operacionais');

        doc.moveDown(0.5);

        doc.fillColor('#007bff')
           .fontSize(12)
           .text(`Lucro Líquido: R$ ${netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
           .text(`${totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0'}% margem`);

        doc.moveDown(2);

        // Analysis by freight type
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .text('ANÁLISE POR TIPO DE FRETE', { underline: true });

        doc.moveDown(0.5);

        // Table headers
        const startY = doc.y;
        doc.fillColor('#333333')
           .fontSize(10)
           .text('Tipo de Frete', 50, startY)
           .text('Quantidade', 150, startY)
           .text('Receita Total', 220, startY)
           .text('Receita Média', 320, startY)
           .text('Participação', 420, startY);

        doc.moveTo(50, doc.y + 5)
           .lineTo(500, doc.y + 5)
           .stroke();

        doc.moveDown(0.5);

        // JBS row
        doc.fontSize(9)
           .text('JBS (Planilha)', 50, doc.y)
           .text(`${jbsFreights.length}`, 150, doc.y)
           .text(`R$ ${jbsRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 220, doc.y)
           .text(`R$ ${jbsFreights.length > 0 ? (jbsRevenue / jbsFreights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`, 320, doc.y)
           .text(`${totalRevenue > 0 ? ((jbsRevenue / totalRevenue) * 100).toFixed(1) : '0'}%`, 420, doc.y);

        doc.moveDown(0.3);

        // Gado Magro row
        doc.text('Gado Magro (Manual)', 50, doc.y)
           .text(`${gadoMagroFreights.length}`, 150, doc.y)
           .text(`R$ ${gadoMagroRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 220, doc.y)
           .text(`R$ ${gadoMagroFreights.length > 0 ? (gadoMagroRevenue / gadoMagroFreights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`, 320, doc.y)
           .text(`${totalRevenue > 0 ? ((gadoMagroRevenue / totalRevenue) * 100).toFixed(1) : '0'}%`, 420, doc.y);

        doc.moveDown(2);

        // Expenses by category
        if (Object.keys(expensesByCategory).length > 0) {
          doc.fillColor('#ff6b35')
             .fontSize(14)
             .text('DESPESAS POR CATEGORIA', { underline: true });

          doc.moveDown(0.5);

          Object.entries(expensesByCategory).forEach(([category, amount]) => {
            doc.fillColor('#333333')
               .fontSize(10)
               .text(`${category}: R$ ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(1) : '0'}% do total)`);
            doc.moveDown(0.2);
          });

          doc.moveDown(1);
        }

        // Operational summary
        doc.fillColor('#ff6b35')
           .fontSize(14)
           .text('RESUMO OPERACIONAL', { underline: true });

        doc.moveDown(0.5);

        doc.fillColor('#333333')
           .fontSize(10)
           .text('Indicadores de Performance:')
           .text(`• Total de Fretes: ${freights.length}`)
           .text(`• Receita Média por Frete: R$ ${freights.length > 0 ? (totalRevenue / freights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`)
           .text(`• Despesa Média por Frete: R$ ${freights.length > 0 ? (totalExpenses / freights.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '0,00'}`);

        doc.moveDown(0.5);

        doc.text('Análise Financeira:')
           .text(`• Margem de Lucro: ${totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) : '0'}%`)
           .text(`• Índice de Despesas: ${totalRevenue > 0 ? ((totalExpenses / totalRevenue) * 100).toFixed(2) : '0'}%`)
           .text(`• ROI Operacional: ${totalExpenses > 0 ? ((netProfit / totalExpenses) * 100).toFixed(2) : '0'}%`);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}