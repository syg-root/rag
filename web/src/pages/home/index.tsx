import { PageContainer } from '@/layouts/components/page-container';
import { NextBanner } from './banner';
import { Datasets } from './datasets';

const Home = () => {
  return (
    <PageContainer>
      <article>
        <header className="mb-8">
          <NextBanner />
        </header>

        <Datasets />
      </article>
    </PageContainer>
  );
};

export default Home;
