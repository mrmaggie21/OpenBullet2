using OpenBullet2.Native.Helpers;
using OpenBullet2.Native.Views.Dialogs;
using System;
using System.IO;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media.Imaging;
using WpfAnimatedGif;

namespace OpenBullet2.Native.Views.Pages
{
    /// <summary>
    /// Interaction logic for About.xaml
    /// </summary>
    public partial class About : Page
    {
        public About()
        {
            InitializeComponent();
            // Use Dispatcher to load images after XAML is fully loaded
            Dispatcher.BeginInvoke(new System.Action(() => LoadImages()), System.Windows.Threading.DispatcherPriority.Loaded);
        }

        private void LoadImages()
        {
            try
            {
                var baseDir = AppDomain.CurrentDomain.BaseDirectory;
                var imagesDir = Path.Combine(baseDir, "Images");

                // Load images by name
                LoadImage("imgMeinname", "meinname.gif", 0.2);
                LoadImage("imgCider", "cider.gif");
                LoadImage("imgFairy", "fairy.gif");
                LoadImage("imgFfaez1", "ffaez.gif");
                LoadImage("imgFfaez2", "ffaez.gif");
                LoadImage("imgLaiteux1", "laiteux.gif");
                LoadImage("imgLaiteux2", "laiteux.gif");
                LoadImage("imgJames", "james.gif");
                LoadImage("imgSjw", "sjw.gif");
                LoadImage("imgThefiendqq", "thefiendqq.gif");
                LoadImage("imgMastercho", "mastercho.gif");
            }
            catch
            {
                // Ignore errors loading images
            }
        }

        private void LoadImage(string imageName, string fileName, double? speedRatio = null)
        {
            try
            {
                var imageControl = this.FindName(imageName) as System.Windows.Controls.Image;
                if (imageControl == null) return;

                var baseDir = AppDomain.CurrentDomain.BaseDirectory;
                var imagePath = Path.Combine(baseDir, "Images", fileName);
                
                if (File.Exists(imagePath))
                {
                    var uri = new Uri(imagePath, UriKind.Absolute);
                    var bitmap = new BitmapImage(uri);
                    bitmap.BeginInit();
                    bitmap.CacheOption = BitmapCacheOption.OnLoad;
                    bitmap.EndInit();
                    
                    ImageBehavior.SetAnimatedSource(imageControl, bitmap);
                    
                    if (speedRatio.HasValue)
                    {
                        ImageBehavior.SetAnimationSpeedRatio(imageControl, speedRatio.Value);
                    }
                }
            }
            catch
            {
                // Ignore errors for this specific image
            }
        }


        private void OpenLicense(object sender, RoutedEventArgs e) => new MainDialog(new LicenseDialog(), "License", true).ShowDialog();

        private void OpenDonation(object sender, RoutedEventArgs e) => Url.Open("https://discourse.openbullet.dev/t/donations/3760");

        private void OpenRepository(object sender, RoutedEventArgs e) => Url.Open("https://github.com/openbullet/OpenBullet2");

        private void OpenForum(object sender, RoutedEventArgs e) => Url.Open("https://discourse.openbullet.dev/");

        private void OpenIssues(object sender, RoutedEventArgs e) => Url.Open("https://github.com/openbullet/OpenBullet2/issues");
    }
}
