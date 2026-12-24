import { useLocaleCurrency } from '../../context/useLocaleCurrency';

const Money = ({
  amountMad,
  forceMad = false,
  showApprox = true,
}: {
  amountMad: number | string | null | undefined;
  forceMad?: boolean;
  showApprox?: boolean;
}) => {
  const { formatMoney } = useLocaleCurrency();

  return <>{formatMoney(amountMad, { forceMad, showApprox })}</>;
};

export default Money;
