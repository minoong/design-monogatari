import { Button } from '@repo/ui/button';
import { ArrowRightIcon } from '@repo/ui/icons/arrow-right';

export default function ButtonSheen() {
  return (
    <Button variant="primary" radius="pill" size="xlarge" sheen="enter">
      견적 시작하기
      <ArrowRightIcon data-icon="inline-end" />
    </Button>
  );
}
