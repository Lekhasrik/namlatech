import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import Header from '../../components/Header/Header';
import HotelForm from '../../components/HotelForm/HotelForm';
import {
  editHotel,
  fetchHotelById,
  selectHotelById,
  selectSelectedHotelStatus,
} from '../../features/hotels/hotelsSlice';

function EditHotel() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hotel = useSelector(selectHotelById(id));
  const detailStatus = useSelector(selectSelectedHotelStatus);
  const dashboardPath = '/';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!hotel && id) {
      dispatch(fetchHotelById(id));
    }
  }, [dispatch, hotel, id]);

  const handleUpdateHotel = async (formData) => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await dispatch(editHotel({ id, data: formData })).unwrap();
      navigate(dashboardPath);
    } catch (error) {
      setSubmitError(
        typeof error === 'string'
          ? error
          : error?.message || 'Unable to update hotel.'
      );
      setIsSubmitting(false);
    }
  };

  if (!hotel && detailStatus === 'loading') {
    return (
      <div className="page-shell">
        <Header
          bannerTitle="Edit Hotel"
          breadcrumbs={[
            { label: 'Dashboard', to: dashboardPath },
            { label: 'Hotels', to: dashboardPath },
            { label: 'Edit' },
          ]}
        />
        <main className="main-content-area">
          <div className="container form-page-container">
            <div className="state-card">Loading hotel record...</div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="page-shell">
        <Helmet>
          <title>Hotel Not Found | NAMLAtech</title>
          <meta
            name="description"
            content="The requested hotel could not be found for editing."
          />
        </Helmet>
        <Header
          bannerTitle="Hotel Not Found"
          breadcrumbs={[
            { label: 'Dashboard', to: dashboardPath },
            { label: 'Hotels', to: dashboardPath },
            { label: 'Not Found' },
          ]}
        />
        <main className="main-content-area">
          <div className="container form-page-container">
            <div className="empty-state-card">
              <h2>Hotel Record Not Found</h2>
              <p>
                We could not find a hotel with ID &ldquo;{id}&rdquo;. It may have
                been deleted or the link may be invalid.
              </p>
              <div className="empty-state-actions">
                <Link to={dashboardPath} className="btn-primary-blue">
                  Back to Hotel Listings
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Helmet>
        <title>Edit {hotel.title} | NAMLAtech</title>
        <meta
          name="description"
          content={`Update details, coordinates, pricing, and image for ${hotel.title}.`}
        />
      </Helmet>

      <Header
        bannerTitle={`Edit: ${hotel.title}`}
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardPath },
          { label: 'Hotels', to: dashboardPath },
          { label: hotel.title, to: `/hotels/${hotel.id}` },
          { label: 'Edit' },
        ]}
      />

      <main className="main-content-area">
        <div className="container form-page-container">
          <HotelForm
            mode="edit"
            initialValues={hotel}
            onSubmit={handleUpdateHotel}
            isSubmitting={isSubmitting}
            submitError={submitError}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default EditHotel;
