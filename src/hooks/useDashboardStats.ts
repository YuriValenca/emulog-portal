'use client';

import { useMemo } from 'react';
import { useProjetosPeriodo } from './useProjetosPeriodo';
import { useLicencas } from './useLicencas';
import { useRegrasDeteccao } from './ocorrencias/useRegrasDeteccao';
import { useOperadores } from './cadastro/useOperadores';
import { calcularEstatisticasDeFogos, calcularEstatisticasDeLicencas, ehCargoDeOperador } from '@/lib/dashboard';
import type { ContextoFaixa } from '@/lib/densidade';
import { intervaloDasDatas } from '@/lib/periodo';
import type { IntervaloDigitado } from '@/helpers/dataLocal';

export function useDashboardStats(
  companyId: string | null,
  datas: IntervaloDigitado,
  caminhaoIds: string[],
  operadorIds: string[],
  clienteIds: string[],
  contextoFaixa: ContextoFaixa
) {
  const projetosQuery = useProjetosPeriodo(companyId, datas);
  const licencasQuery = useLicencas(companyId);
  const { regras } = useRegrasDeteccao(companyId);
  const operadoresQuery = useOperadores(companyId);

  const idsDosOperadores = useMemo(
    () => new Set(operadoresQuery.itens.filter((membro) => ehCargoDeOperador(membro.cargo)).map((membro) => membro.id)),
    [operadoresQuery.itens]
  );

  const data = useMemo(() => {
    if (!projetosQuery.data || !licencasQuery.data || operadoresQuery.isLoading) return undefined;
    const agora = new Date();
    return {
      ...calcularEstatisticasDeFogos(
        projetosQuery.data,
        { ...intervaloDasDatas(datas), caminhaoIds, operadorIds, clienteIds },
        contextoFaixa,
        regras,
        idsDosOperadores,
        agora
      ),
      ...calcularEstatisticasDeLicencas(licencasQuery.data, agora),
    };
  }, [projetosQuery.data, licencasQuery.data, operadoresQuery.isLoading, idsDosOperadores, datas, contextoFaixa, regras, caminhaoIds, operadorIds, clienteIds]);

  return {
    data,
    isLoading: projetosQuery.isLoading || licencasQuery.isLoading || operadoresQuery.isLoading,
    isError: projetosQuery.isError || licencasQuery.isError,
    isAtualizando: projetosQuery.isPlaceholderData,
  };
}
