import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import HotelForm from '../../components/HotelForm/HotelForm';
import { addHotel } from '../../features/hotels/hotelsSlice';

function AddHotel() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleCreateHotel = async (formData) => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await dispatch(addHotel(formData)).unwrap();
      navigate('/');
    } catch (error) {
      setSubmitError(
        typeof error === 'string'
          ? error
          : error?.message || 'Unable to save hotel.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <Helmet>
        <title>Add New Hotel | NAMLAtech Hotel Listing</title>
        <meta
          name="description"
          content="Add a new hotel listing with image preview, coordinates, description, and nightly rate."
        />
      </Helmet>

      <Header
        bannerTitle="Add New Hotel"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Hotels', to: '/' },
          { label: 'Add Hotel' },
        ]}
      />

      <main className="main-content-area">
        <div className="container form-page-container">
          <HotelForm
            mode="add"
            onSubmit={handleCreateHotel}
            isSubmitting={isSubmitting}
            submitError={submitError}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default AddHotel;
