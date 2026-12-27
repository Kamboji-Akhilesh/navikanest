import Checkout from '@/components/Checkout';
import { razorpayReady } from '@/lib/orders';

export default function Page() {
  return <Checkout online={razorpayReady()} />;
}
