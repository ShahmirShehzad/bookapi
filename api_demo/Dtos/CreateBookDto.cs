using System.ComponentModel.DataAnnotations;

namespace api_demo.Dtos
{
    public class CreateBookDto
    {
        [Required]
        public string Title { get; set; }

        [Required]
        public string Author { get; set; }

        public string Genre { get; set; }

        [Range(1, 10000)]
        public int Price { get; set; }

        [Range(1450, 2100)]
        public int PublishedYear { get; set; }

        [Required]
        [RegularExpression(@"^\d{13}$", ErrorMessage = "ISBN must be exactly 13 digits.")]
        public string ISBN { get; set; }
    }

}
